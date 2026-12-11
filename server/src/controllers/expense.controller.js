import Expense from '../models/Expense.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter, resolveTenantId, assertSameTenant } from '../middleware/auth.js';
import { getPaginationParams } from '../utils/helpers.js';

// POST /api/v1/expenses
export const submitExpense = asyncHandler(async (req, res, next) => {
  const { title, category, amount, expenseDate, description, receipts, projectCode } = req.body;
  if (!title || !category || !amount || !expenseDate || !description) {
    return next(new ApiError(400, 'Title, category, amount, date, and description are required'));
  }
  if (amount <= 0) return next(new ApiError(400, 'Amount must be positive'));

  const companyId = resolveTenantId(req);
  const expense = await Expense.create({
    user: req.user.id, companyId, title, category, amount,
    expenseDate, description, receipts: receipts || [],
    projectCode: projectCode || '',
    status: 'pending_manager',
    approvalStage: 'manager',
    managerApproval: { status: 'pending' },
    hrApproval: { status: 'pending' },
  });

  // Notify reporting manager
  const applicant = await User.findById(req.user.id).select('reportingManager firstName');
  if (applicant?.reportingManager) {
    await Notification.create({
      recipient: applicant.reportingManager,
      companyId, sender: req.user.id,
      title: 'New Expense Claim (Awaiting Your Approval)',
      message: `${req.user.firstName} submitted an expense claim of ₹${amount.toLocaleString('en-IN')} for ${category}.`,
      type: 'system_alert', relatedModel: 'Expense', relatedId: expense._id,
    });
  }

  res.status(201).json(ApiResponse.success(expense, 'Expense claim submitted for manager approval', 201));
});

// GET /api/v1/expenses/my
export const getMyExpenses = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  if (req.query.status) query.status = req.query.status;
  const [expenses, total] = await Promise.all([
    Expense.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Expense.countDocuments(query),
  ]);
  res.json(ApiResponse.success({ expenses, total, page, limit }));
});

// GET /api/v1/expenses
export const getAllExpenses = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { ...getTenantFilter(req) };
  if (req.query.status)   query.status   = req.query.status;
  if (req.query.category) query.category = req.query.category;
  const [expenses, total] = await Promise.all([
    Expense.find(query)
      .populate('user', 'firstName lastName employeeId designation')
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    Expense.countDocuments(query),
  ]);
  res.json(ApiResponse.success({ expenses, total, page, limit }));
});

// PATCH /api/v1/expenses/:id/status
export const updateExpenseStatus = asyncHandler(async (req, res, next) => {
  const { status, adminRemarks, approvedAmount } = req.body;
  const expense = await Expense.findById(req.params.id).populate('user', 'firstName lastName email');
  if (!expense) return next(new ApiError(404, 'Expense claim not found'));
  assertSameTenant(req, expense.companyId, 'Access denied: Expense claim belongs to another organization');

  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;

  if (status === 'approved') {
    // Stage 1: Manager approval
    if (expense.status === 'pending_manager' || expense.status === 'pending') {
      expense.managerApproval = { status: 'approved', approvedBy: req.user.id, approvedByName: approverName, approvedAt: new Date(), remarks: adminRemarks || '' };
      expense.status = 'pending_hr';
      expense.approvalStage = 'hr';
      await expense.save();
      await Notification.create({ recipient: expense.user._id, companyId: expense.companyId, sender: req.user.id, title: 'Expense Claim — Manager Approved', message: `Your expense claim for ₹${expense.amount.toLocaleString('en-IN')} (${expense.category}) has been approved by your manager and forwarded to HR.`, type: 'system_alert' });
      return res.json(ApiResponse.success(expense, 'Expense approved by manager, forwarded to HR'));
    }
    // Stage 2: HR approval
    if (expense.status === 'pending_hr') {
      expense.hrApproval = { status: 'approved', approvedBy: req.user.id, approvedByName: approverName, approvedAt: new Date(), remarks: adminRemarks || '' };
      expense.status = 'approved';
      expense.approvalStage = 'completed';
      expense.approvedAmount = approvedAmount ?? expense.amount;
      expense.approvedBy = req.user.id;
      if (adminRemarks) expense.adminRemarks = adminRemarks;
      await expense.save();
      await Notification.create({ recipient: expense.user._id, companyId: expense.companyId, sender: req.user.id, title: 'Expense Claim Fully Approved ✓', message: `Your expense claim for ₹${expense.amount.toLocaleString('en-IN')} has been fully approved. Approved amount: ₹${expense.approvedAmount.toLocaleString('en-IN')}.`, type: 'system_alert' });
      await AuditLog.log({ companyId: expense.companyId, actor: req.user.id, actorName: approverName, actorRole: req.user.role, action: 'EXPENSE_APPROVED', module: 'expense', targetId: expense._id, targetModel: 'Expense', newState: { status: 'approved', approvedAmount: expense.approvedAmount } });
      return res.json(ApiResponse.success(expense, 'Expense claim fully approved'));
    }
  }

  // Reject or other status
  expense.status = status;
  expense.approvedBy = req.user.id;
  if (adminRemarks) expense.adminRemarks = adminRemarks;
  await expense.save();
  await Notification.create({ recipient: expense.user._id, companyId: expense.companyId, sender: req.user.id, title: `Expense Claim ${status.toUpperCase()}`, message: `Your expense claim for ₹${expense.amount.toLocaleString('en-IN')} (${expense.category}) has been ${status}.`, type: 'system_alert' });
  res.json(ApiResponse.success(expense, `Expense claim ${status}`));
});
