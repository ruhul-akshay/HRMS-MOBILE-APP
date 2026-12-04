import AttendanceRegularization from '../models/AttendanceRegularization.js';
import Attendance from '../models/Attendance.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter } from '../middleware/auth.js';
import { getPaginationParams, formatDate } from '../utils/helpers.js';

// POST /api/v1/regularization
export const submitRegularization = asyncHandler(async (req, res, next) => {
  const { date, requestedCheckIn, requestedCheckOut, requestedStatus, reason, workType, attachment } = req.body;
  if (!date || !reason) return next(new ApiError(400, 'Date and reason are required'));

  const companyId = req.companyId || req.user.companyId;

  // Prevent duplicate pending request for the same date
  const existing = await AttendanceRegularization.findOne({
    user: req.user.id,
    date: new Date(date),
    status: { $in: ['pending', 'pending_manager', 'pending_hr'] },
  });
  if (existing) return next(new ApiError(400, 'A regularization request for this date is already pending approval'));

  const reg = await AttendanceRegularization.create({
    user: req.user.id, companyId,
    date: new Date(date),
    requestedCheckIn, requestedCheckOut,
    requestedStatus: requestedStatus || 'present',
    reason, workType: workType || 'office',
    attachment: attachment || '',
    status: 'pending_manager', approvalStage: 'manager',
    managerApproval: { status: 'pending' },
    hrApproval: { status: 'pending' },
  });

  const applicant = await User.findById(req.user.id).select('reportingManager firstName');
  if (applicant?.reportingManager) {
    await Notification.create({
      recipient: applicant.reportingManager,
      companyId, sender: req.user.id,
      title: 'Attendance Regularization Request',
      message: `${req.user.firstName} requested attendance regularization for ${formatDate(date)}.`,
      type: 'system_alert', relatedModel: 'AttendanceRegularization', relatedId: reg._id,
    });
  }

  res.status(201).json(ApiResponse.success(reg, 'Regularization request submitted for manager approval', 201));
});

// GET /api/v1/regularization/my
export const getMyRegularizations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const [regularizations, total] = await Promise.all([
    AttendanceRegularization.find({ user: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AttendanceRegularization.countDocuments({ user: req.user.id }),
  ]);
  res.json(ApiResponse.success({ regularizations, total, page, limit }));
});

// GET /api/v1/regularization
export const getAllRegularizations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { ...getTenantFilter(req) };
  if (req.query.status) query.status = req.query.status;
  const [regularizations, total] = await Promise.all([
    AttendanceRegularization.find(query)
      .populate('user', 'firstName lastName employeeId designation')
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    AttendanceRegularization.countDocuments(query),
  ]);
  res.json(ApiResponse.success({ regularizations, total, page, limit }));
});

// PATCH /api/v1/regularization/:id/status
export const updateRegularizationStatus = asyncHandler(async (req, res, next) => {
  const { status, adminRemarks } = req.body;
  const reg = await AttendanceRegularization.findById(req.params.id)
    .populate('user', 'firstName lastName email _id');
  if (!reg) return next(new ApiError(404, 'Regularization request not found'));

  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;

  if (status === 'approved') {
    // Stage 1: Manager approval
    if (reg.status === 'pending_manager' || reg.status === 'pending') {
      reg.managerApproval = { status: 'approved', approvedBy: req.user.id, approvedByName: approverName, approvedAt: new Date(), remarks: adminRemarks || '' };
      reg.status = 'pending_hr';
      reg.approvalStage = 'hr';
      await reg.save();
      await Notification.create({ recipient: reg.user._id, companyId: reg.companyId, sender: req.user.id, title: 'Regularization — Manager Approved', message: `Your attendance regularization for ${formatDate(reg.date)} was approved by your manager and forwarded to HR.`, type: 'system_alert' });
      return res.json(ApiResponse.success(reg, 'Regularization approved by manager, forwarded to HR'));
    }
    // Stage 2: HR approval → apply to attendance record
    if (reg.status === 'pending_hr') {
      reg.hrApproval = { status: 'approved', approvedBy: req.user.id, approvedByName: approverName, approvedAt: new Date(), remarks: adminRemarks || '' };
      reg.status = 'approved';
      reg.approvalStage = 'completed';
      reg.approvedBy = req.user.id;
      if (adminRemarks) reg.adminRemarks = adminRemarks;
      await reg.save();

      // Apply to actual attendance record
      try {
        const dateStr = formatDate(reg.date);
        const updatedAttendance = await Attendance.findOneAndUpdate(
          { user: reg.user._id, date: dateStr },
          {
            user: reg.user._id, companyId: reg.companyId,
            date: dateStr, status: reg.requestedStatus,
            workType: reg.workType,
            isRegularized: true,
            notes: `Regularized: ${reg.reason}`,
            ...(reg.requestedCheckIn  ? { 'checkIn.time':  new Date(`${dateStr}T${reg.requestedCheckIn}:00`)  } : {}),
            ...(reg.requestedCheckOut ? { 'checkOut.time': new Date(`${dateStr}T${reg.requestedCheckOut}:00`) } : {}),
          },
          { upsert: true, new: true }
        );
        reg.attendanceId = updatedAttendance._id;
        await reg.save();
      } catch (e) {
        console.error('[Regularization] attendance update error:', e.message);
      }

      await Notification.create({ recipient: reg.user._id, companyId: reg.companyId, sender: req.user.id, title: 'Attendance Regularized ✓', message: `Your attendance for ${formatDate(reg.date)} has been regularized and updated in the system.`, type: 'system_alert' });
      await AuditLog.log({ companyId: reg.companyId, actor: req.user.id, actorName: approverName, actorRole: req.user.role, action: 'REGULARIZATION_APPROVED', module: 'attendance', targetId: reg._id, targetModel: 'AttendanceRegularization', newState: { status: 'approved', requestedStatus: reg.requestedStatus } });
      return res.json(ApiResponse.success(reg, 'Attendance regularized successfully'));
    }
  }

  // Reject
  reg.status = status;
  reg.approvedBy = req.user.id;
  if (adminRemarks) reg.adminRemarks = adminRemarks;
  await reg.save();
  await Notification.create({ recipient: reg.user._id, companyId: reg.companyId, sender: req.user.id, title: `Regularization ${status.toUpperCase()}`, message: `Your attendance regularization request for ${formatDate(reg.date)} was ${status}.`, type: 'system_alert' });
  res.json(ApiResponse.success(reg, `Regularization ${status}`));
});
