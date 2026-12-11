import Allowance from '../models/Allowance.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter, resolveTenantId, assertSameTenant } from '../middleware/auth.js';

// @desc    Submit an allowance / reimbursement claim
// @route   POST /api/v1/allowances
// @access  Employee
export const applyAllowance = asyncHandler(async (req, res, next) => {
  const {
    category,
    amount,
    expenseDate,
    merchantName,
    invoiceNumber,
    description,
    projectCode,
    billReceipt
  } = req.body;

  if (!amount || amount <= 0 || !expenseDate || !merchantName || !description) {
    return next(new ApiError(400, 'Amount, expense date, merchant name, and description are required'));
  }

  const companyId = resolveTenantId(req);

  const claim = await Allowance.create({
    user: req.user.id,
    companyId,
    category: category || 'travel_conveyance',
    amount: Number(amount),
    expenseDate,
    merchantName: merchantName.trim(),
    invoiceNumber: invoiceNumber ? invoiceNumber.trim() : '',
    description: description.trim(),
    projectCode: projectCode || 'ASTPL-GENERAL',
    payoutMode: 'Direct Bank Credit with Monthly Payroll',
    billReceipt: billReceipt || '',
    status: 'pending_manager',
    approvalStage: 'manager',
    managerApproval: { status: 'pending' },
    hrApproval: { status: 'pending' }
  });

  // Notify HR & Finance
  const admins = await User.find({ companyId, role: { $in: ['admin', 'hr'] } });
  for (const admin of admins) {
    await Notification.create({
      recipient: admin._id,
      companyId,
      sender: req.user.id,
      title: 'New Allowance Claim (Stage 1: Manager Review)',
      message: `${req.user.firstName || 'Employee'} submitted an allowance claim of ₹${Number(amount).toLocaleString('en-IN')} for ${merchantName}.`,
      type: 'system_alert',
      relatedModel: 'Allowance',
      relatedId: claim._id
    });
  }

  res.status(201).json(ApiResponse.success(claim, 'Allowance claim submitted for Manager approval', 201));
});

// @desc    Get my allowance claims & summary
// @route   GET /api/v1/allowances/my
// @access  Employee
export const getMyAllowances = asyncHandler(async (req, res) => {
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  const claims = await Allowance.find(query).sort({ createdAt: -1 });

  const totalClaimed = claims.reduce((acc, c) => acc + c.amount, 0);
  const totalApproved = claims.filter(c => c.status === 'approved' || c.status === 'settled').reduce((acc, c) => acc + c.amount, 0);
  const totalPending = claims.filter(c => c.status === 'pending').reduce((acc, c) => acc + c.amount, 0);

  res.status(200).json(ApiResponse.success({
    claims,
    summary: {
      totalQuota: 45000,
      totalClaimed,
      totalApproved,
      totalPending,
      remainingQuota: Math.max(0, 45000 - totalApproved)
    }
  }));
});

// @desc    Get all company allowance claims (Admin/HR/Finance)
// @route   GET /api/v1/allowances
// @access  Admin, HR
export const getAllAllowances = asyncHandler(async (req, res) => {
  const query = { ...getTenantFilter(req) };
  if (req.query.status) query.status = req.query.status;
  if (req.query.category) query.category = req.query.category;

  const claims = await Allowance.find(query)
    .populate('user', 'firstName lastName employeeId designation email')
    .sort({ createdAt: -1 });

  res.status(200).json(ApiResponse.success(claims));
});

// @desc    Approve / reject / settle allowance claim
// @route   PATCH /api/v1/allowances/:id/status
// @access  Admin, HR, Manager
export const updateAllowanceStatus = asyncHandler(async (req, res, next) => {
  const { status, adminRemarks, settledMonth } = req.body;
  const claim = await Allowance.findById(req.params.id);
  if (!claim) return next(new ApiError(404, 'Allowance claim not found'));
  assertSameTenant(req, claim.companyId, 'Access denied: Allowance claim belongs to another organization');

  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;

  if (status === 'approved') {
    // Stage 1: Manager approval
    if (claim.status === 'pending_manager' || claim.status === 'pending') {
      claim.managerApproval = {
        status: 'approved',
        approvedBy: req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by Manager'
      };
      claim.status = 'pending_hr';
      claim.approvalStage = 'hr';
      await claim.save();

      return res.status(200).json(ApiResponse.success(claim, 'Allowance claim approved by Manager. Forwarded to HR for final sign-off.'));
    }

    // Stage 2: HR approval
    if (claim.status === 'pending_hr') {
      claim.hrApproval = {
        status: 'approved',
        approvedBy: req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by HR Operations'
      };
      claim.status = 'approved';
      claim.approvalStage = 'completed';
      claim.approvedBy = req.user.id;
      if (adminRemarks) claim.adminRemarks = adminRemarks;
      if (settledMonth) claim.settledMonth = settledMonth;
      await claim.save();

      // Notify employee
      await Notification.create({
        recipient: claim.user,
        companyId: claim.companyId,
        sender: req.user.id,
        title: 'Allowance Claim Approved (HR Final)',
        message: `Your allowance claim for ₹${claim.amount.toLocaleString('en-IN')} (${claim.merchantName}) has been granted final approval by HR.`,
        type: 'system_alert'
      });

      return res.status(200).json(ApiResponse.success(claim, 'Allowance claim granted final approval by HR'));
    }
  }

  // Reject or other status updates
  const stage = (claim.status === 'pending_manager' || claim.status === 'pending') ? 'manager' : 'hr';
  claim.status = status;
  claim.approvedBy = req.user.id;
  if (adminRemarks) claim.adminRemarks = adminRemarks;
  if (settledMonth) claim.settledMonth = settledMonth;
  await claim.save();

  // Notify employee
  await Notification.create({
    recipient: claim.user,
    companyId: claim.companyId,
    sender: req.user.id,
    title: `Allowance Claim ${status.toUpperCase()}`,
    message: `Your allowance claim for ₹${claim.amount.toLocaleString('en-IN')} (${claim.merchantName}) has been ${status} at ${stage} review.`,
    type: 'system_alert'
  });

  res.status(200).json(ApiResponse.success(claim, `Allowance claim status updated to ${status}`));
});
