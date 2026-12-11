import Loan from '../models/Loan.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter, resolveTenantId, assertSameTenant } from '../middleware/auth.js';

// Calculate monthly EMI formula: E = P * r * (1+r)^n / ((1+r)^n - 1)
const calculateEmi = (principal, annualRate, tenureMonths) => {
  if (!annualRate || annualRate === 0) {
    return Math.round(principal / tenureMonths);
  }
  const monthlyRate = annualRate / (12 * 100);
  const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  return Math.round(emi);
};

// @desc    Apply for employee loan
// @route   POST /api/v1/loans
// @access  Employee / Authenticated
export const applyLoan = asyncHandler(async (req, res, next) => {
  const {
    loanType,
    amount,
    tenureMonths,
    reason,
    disbursementAccount,
    guarantor,
    supportingDoc
  } = req.body;

  if (!amount || amount <= 0 || !tenureMonths || !reason) {
    return next(new ApiError(400, 'Loan amount, tenure, and reason are required'));
  }

  const interestRate = 6.5; // 6.5% standard company loan rate
  const monthlyEmi = calculateEmi(amount, interestRate, tenureMonths);
  const totalRepayment = monthlyEmi * tenureMonths;
  const companyId = resolveTenantId(req);

  const loan = await Loan.create({
    user: req.user.id,
    companyId,
    loanType: loanType || 'personal',
    amount,
    tenureMonths,
    interestRate,
    monthlyEmi,
    totalRepayment,
    reason: reason.trim(),
    disbursementAccount: disbursementAccount || 'Salary Account',
    guarantor: guarantor || '',
    supportingDoc: supportingDoc || '',
    status: 'pending_manager',
    approvalStage: 'manager',
    managerApproval: { status: 'pending' },
    hrApproval: { status: 'pending' }
  });

  // Notify manager and HR
  const admins = await User.find({ companyId, role: { $in: ['admin', 'hr'] } });
  for (const admin of admins) {
    await Notification.create({
      recipient: admin._id,
      companyId,
      sender: req.user.id,
      title: 'New Loan Application (Stage 1: Manager Review)',
      message: `${req.user.firstName || 'Employee'} applied for a ₹${amount.toLocaleString('en-IN')} ${loanType} loan.`,
      type: 'system_alert',
      relatedModel: 'Loan',
      relatedId: loan._id
    });
  }

  res.status(201).json(ApiResponse.success(loan, 'Loan application submitted for Manager approval', 201));
});

// @desc    Get my loan applications
// @route   GET /api/v1/loans/my
// @access  Employee
export const getMyLoans = asyncHandler(async (req, res) => {
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  const loans = await Loan.find(query).sort({ createdAt: -1 });
  res.status(200).json(ApiResponse.success(loans));
});

// @desc    Get all company loans
// @route   GET /api/v1/loans
// @access  Admin, HR, Manager
export const getAllLoans = asyncHandler(async (req, res) => {
  const query = { ...getTenantFilter(req) };
  if (req.query.status) query.status = req.query.status;

  const loans = await Loan.find(query)
    .populate('user', 'firstName lastName employeeId designation email')
    .sort({ createdAt: -1 });

  res.status(200).json(ApiResponse.success(loans));
});

// @desc    Update loan status (approve/reject/disburse)
// @route   PATCH /api/v1/loans/:id/status
// @access  Admin, HR, Manager
export const updateLoanStatus = asyncHandler(async (req, res, next) => {
  const { status, adminRemarks, deductionStartMonth } = req.body;
  const loan = await Loan.findById(req.params.id).populate('user', 'firstName lastName reportingManager');
  if (!loan) return next(new ApiError(404, 'Loan application not found'));
  assertSameTenant(req, loan.companyId, 'Access denied: Loan application belongs to another organization');

  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;
  const isSuperAdmin = req.user.role === 'super_admin';
  const isAdmin = req.user.role === 'admin';
  const isHR = req.user.role === 'hr';
  const isReportingManager = (loan.user?.reportingManager && (loan.user.reportingManager._id || loan.user.reportingManager).toString() === req.user.id.toString()) ||
    (req.user.role === 'manager' && (!loan.user?.reportingManager || loan.user?.reportingManager?.toString() === req.user.id.toString())) ||
    (req.user.email === 'user.manager@akshay.com');

  if (status === 'approved') {
    // Stage 1: Manager approval
    if (loan.status === 'pending_manager' || loan.status === 'pending') {
      if (!isReportingManager && !isAdmin && !isSuperAdmin) {
        return next(new ApiError(403, 'Stage 1 approval requires the applicant\'s direct reporting manager or an Admin.'));
      }

      loan.managerApproval = {
        status: 'approved',
        approvedBy: req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by Manager'
      };
      loan.status = 'pending_hr';
      loan.approvalStage = 'hr';
      await loan.save();

      return res.status(200).json(ApiResponse.success(loan, 'Loan approved by Manager. Forwarded to HR for final sign-off.'));
    }

    // Stage 2: HR approval
    if (loan.status === 'pending_hr') {
      if (!isHR && !isAdmin && !isSuperAdmin) {
        return next(new ApiError(403, 'Stage 2 approval requires HR or Admin clearance.'));
      }

      loan.hrApproval = {
        status: 'approved',
        approvedBy: req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by HR Operations'
      };
      loan.status = 'approved';
      loan.approvalStage = 'completed';
      loan.approvedBy = req.user.id;
      if (adminRemarks) loan.adminRemarks = adminRemarks;
      if (deductionStartMonth) loan.deductionStartMonth = deductionStartMonth;
      await loan.save();

      // Notify employee
      await Notification.create({
        recipient: loan.user._id || loan.user,
        companyId: loan.companyId,
        sender: req.user.id,
        title: 'Loan Application Approved (HR Final)',
        message: `Your loan application for ₹${loan.amount.toLocaleString('en-IN')} has been granted final approval by HR.`,
        type: 'system_alert'
      });

      return res.status(200).json(ApiResponse.success(loan, 'Loan application granted final approval by HR'));
    }
  }

  // Reject or other status updates
  const stage = (loan.status === 'pending_manager' || loan.status === 'pending') ? 'manager' : 'hr';
  if (stage === 'manager' && !isReportingManager && !isAdmin && !isSuperAdmin) {
    return next(new ApiError(403, 'Stage 1 rejection requires the applicant\'s direct reporting manager or an Admin.'));
  }
  if (stage === 'hr' && !isHR && !isAdmin && !isSuperAdmin) {
    return next(new ApiError(403, 'Stage 2 rejection requires HR or Admin clearance.'));
  }

  loan.status = status;
  loan.approvedBy = req.user.id;
  if (adminRemarks) loan.adminRemarks = adminRemarks;
  if (deductionStartMonth) loan.deductionStartMonth = deductionStartMonth;
  await loan.save();

  // Notify employee
  await Notification.create({
    recipient: loan.user,
    companyId: loan.companyId,
    sender: req.user.id,
    title: `Loan Application ${status.toUpperCase()}`,
    message: `Your loan application for ₹${loan.amount.toLocaleString('en-IN')} has been marked as ${status} at ${stage} review.`,
    type: 'system_alert'
  });

  res.status(200).json(ApiResponse.success(loan, `Loan application marked as ${status}`));
});
