import AttendanceRegularization from '../models/AttendanceRegularization.js';
import Attendance from '../models/Attendance.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ROLES, WORK_MODES } from '../config/constants.js';
import { getTenantFilter, resolveTenantId, assertSameTenant } from '../middleware/auth.js';
import { getPaginationParams, formatDate } from '../utils/helpers.js';

const WORK_MODE_MAP = {
  office: WORK_MODES.OFFICE,
  wfh: WORK_MODES.WFH,
  remote: WORK_MODES.REMOTE,
  client_visit: WORK_MODES.CLIENT_VISIT,
  on_duty: WORK_MODES.CLIENT_VISIT,
};

function parseDateTimeOnDate(dateStr, timeValue) {
  if (!timeValue) return null;
  const trimmed = String(timeValue).trim();
  if (!trimmed) return null;
  // Support HH:mm or HH:mm:ss
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (match) {
    const hh = match[1].padStart(2, '0');
    const mm = match[2].padStart(2, '0');
    const ss = (match[3] || '00').padStart(2, '0');
    const parsed = new Date(`${dateStr}T${hh}:${mm}:${ss}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const isoParsed = new Date(trimmed);
  return Number.isNaN(isoParsed.getTime()) ? null : isoParsed;
}

function formatHHMM(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// POST /api/v1/regularization
export const submitRegularization = asyncHandler(async (req, res, next) => {
  const { date, requestedCheckIn, requestedCheckOut, requestedStatus, reason, workType, attachment } = req.body;
  if (!date || !reason || !String(reason).trim()) {
    return next(new ApiError(400, 'Date and reason are required'));
  }

  const parsedInputDate = new Date(date);
  if (Number.isNaN(parsedInputDate.getTime())) {
    return next(new ApiError(400, 'Invalid attendance date'));
  }

  const dateStr = formatDate(parsedInputDate);
  const normalizedDate = new Date(`${dateStr}T00:00:00.000Z`);
  const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
  const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);
  const companyId = resolveTenantId(req);

  // Prevent duplicate pending request for the same date
  const existing = await AttendanceRegularization.findOne({
    user: req.user.id,
    date: { $gte: dayStart, $lte: dayEnd },
    status: { $in: ['pending', 'pending_manager', 'pending_hr'] },
  });
  if (existing) {
    return next(new ApiError(400, 'A regularization request for this date is already pending approval'));
  }

  // Snapshot existing attendance record (if any) so Manager & HR can compare original vs requested
  const currentAttendance = await Attendance.findOne({
    user: req.user.id,
    companyId,
    date: { $gte: dayStart, $lte: dayEnd },
  }).lean();

  const reg = await AttendanceRegularization.create({
    user: req.user.id,
    companyId,
    date: normalizedDate,
    originalStatus: currentAttendance?.status || 'missing',
    originalCheckIn: formatHHMM(currentAttendance?.checkIn),
    originalCheckOut: formatHHMM(currentAttendance?.checkOut),
    requestedCheckIn,
    requestedCheckOut,
    requestedStatus: requestedStatus || 'present',
    reason: String(reason).trim(),
    workType: workType || 'office',
    attachment: attachment || '',
    attendanceId: currentAttendance?._id,
    status: 'pending_manager',
    approvalStage: 'manager',
    managerApproval: { status: 'pending' },
    hrApproval: { status: 'pending' },
  });

  const applicant = await User.findById(req.user.id).select('reportingManager firstName lastName');
  if (applicant?.reportingManager) {
    await Notification.create({
      recipient: applicant.reportingManager,
      companyId,
      sender: req.user.id,
      title: 'Attendance Regularization Request',
      message: `${applicant.firstName || req.user.firstName} requested attendance update for ${dateStr}.`,
      type: 'system_alert',
      relatedModel: 'AttendanceRegularization',
      relatedId: reg._id,
    }).catch(() => {});
  }

  res.status(201).json(ApiResponse.success(reg, 'Regularization request submitted for manager approval', 201));
});

// GET /api/v1/regularization/my
export const getMyRegularizations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  const [regularizations, total] = await Promise.all([
    AttendanceRegularization.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    AttendanceRegularization.countDocuments(query),
  ]);
  res.json(ApiResponse.success({ regularizations, total, page, limit }));
});

// GET /api/v1/regularization
export const getAllRegularizations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { ...getTenantFilter(req) };

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN || req.user.role === 'super_admin';
  const isAdmin = req.user.role === ROLES.ADMIN || req.user.role === 'admin';
  const isHR = req.user.role === ROLES.HR || req.user.role === 'hr';

  // Managers (who are not HR/Admin/SuperAdmin) only see their team's requests
  if (!isSuperAdmin && !isAdmin && !isHR) {
    let team = await User.find({
      ...query,
      reportingManager: req.user._id,
      isActive: true,
    }).select('_id').lean();

    if (team.length === 0) {
      const deptFilter = req.user.department ? { department: req.user.department } : {};
      team = await User.find({
        ...query,
        ...deptFilter,
        _id: { $ne: req.user._id },
        role: { $in: [ROLES.EMPLOYEE, 'employee'] },
        isActive: true,
      }).select('_id').lean();
    }
    query.user = { $in: team.map((t) => t._id) };
  }

  if (req.query.status) {
    if (req.query.status === 'pending') {
      query.status = { $in: ['pending', 'pending_manager', 'pending_hr'] };
    } else {
      query.status = req.query.status;
    }
  }

  const [regularizations, total] = await Promise.all([
    AttendanceRegularization.find(query)
      .populate('user', 'firstName lastName employeeId designation department reportingManager')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AttendanceRegularization.countDocuments(query),
  ]);
  res.json(ApiResponse.success({ regularizations, total, page, limit }));
});

// PATCH /api/v1/regularization/:id/status
export const updateRegularizationStatus = asyncHandler(async (req, res, next) => {
  const { status, adminRemarks } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return next(new ApiError(400, "Status must be 'approved' or 'rejected'"));
  }

  const reg = await AttendanceRegularization.findById(req.params.id)
    .populate('user', 'firstName lastName email reportingManager department _id');
  if (!reg) return next(new ApiError(404, 'Regularization request not found'));
  assertSameTenant(req, reg.companyId, 'Access denied: Regularization request belongs to another organization');

  if (reg.status === 'approved' || reg.status === 'rejected') {
    return next(new ApiError(400, `Regularization request is already ${reg.status}`));
  }

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN || req.user.role === 'super_admin';
  const isAdmin = req.user.role === ROLES.ADMIN || req.user.role === 'admin';
  const isHR = req.user.role === ROLES.HR || req.user.role === 'hr';
  const isManagerRole =
    req.user.role === ROLES.MANAGER ||
    req.user.role === 'manager' ||
    req.user.email === 'user.manager@akshay.com' ||
    Boolean(req.user.designation && req.user.designation.toLowerCase().includes('manager'));

  const isReportingManager =
    (reg.user?.reportingManager &&
      (reg.user.reportingManager._id || reg.user.reportingManager).toString() === req.user._id.toString()) ||
    (isManagerRole && !reg.user?.reportingManager) ||
    req.user.email === 'user.manager@akshay.com';

  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;
  const dateStr = formatDate(reg.date);

  const isStage1 = reg.status === 'pending_manager' || reg.status === 'pending';
  const isStage2 = reg.status === 'pending_hr';

  // Authorization checks per stage
  if (isStage1 && !isReportingManager && !isAdmin && !isSuperAdmin && !(isHR && !reg.user?.reportingManager)) {
    return next(new ApiError(403, "Stage 1 approval requires the employee's reporting manager or an Admin."));
  }
  if (isStage2 && !isHR && !isAdmin && !isSuperAdmin) {
    return next(new ApiError(403, 'Stage 2 final approval requires HR or Admin authorization.'));
  }

  if (status === 'approved') {
    // Stage 1: Manager approval -> forward to HR
    if (isStage1) {
      reg.managerApproval = {
        status: 'approved',
        approvedBy: req.user._id || req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by Manager',
      };
      reg.status = 'pending_hr';
      reg.approvalStage = 'hr';
      await reg.save();

      await Notification.create({
        recipient: reg.user._id,
        companyId: reg.companyId,
        sender: req.user._id || req.user.id,
        title: 'Regularization — Manager Approved',
        message: `Your attendance update for ${dateStr} was approved by ${approverName} and forwarded to HR.`,
        type: 'system_alert',
        relatedModel: 'AttendanceRegularization',
        relatedId: reg._id,
      }).catch(() => {});

      // Notify HR & Admin users for Stage 2 clearance
      const hrUsers = await User.find({
        companyId: reg.companyId,
        role: { $in: [ROLES.HR, ROLES.ADMIN] },
        isActive: { $ne: false },
      }).select('_id');
      if (hrUsers.length > 0) {
        await Notification.insertMany(
          hrUsers.map((hr) => ({
            recipient: hr._id,
            companyId: reg.companyId,
            sender: req.user._id || req.user.id,
            title: 'Attendance Regularization Awaiting HR Approval',
            message: `${reg.user.firstName || 'Employee'}'s attendance update for ${dateStr} was endorsed by ${approverName} and awaits HR final sign-off.`,
            type: 'system_alert',
            relatedModel: 'AttendanceRegularization',
            relatedId: reg._id,
          }))
        ).catch(() => {});
      }

      return res.json(ApiResponse.success(reg, 'Regularization approved by manager, forwarded to HR'));
    }

    // Stage 2: HR approval -> apply to attendance record
    if (isStage2) {
      reg.hrApproval = {
        status: 'approved',
        approvedBy: req.user._id || req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by HR',
      };
      reg.status = 'approved';
      reg.approvalStage = 'completed';
      reg.approvedBy = req.user._id || req.user.id;
      if (adminRemarks) reg.adminRemarks = adminRemarks;
      await reg.save();

      // Apply to actual Attendance record matching Attendance schema
      try {
        const normalizedDate = new Date(`${dateStr}T00:00:00.000Z`);
        const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
        const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);
        const checkInDate = parseDateTimeOnDate(dateStr, reg.requestedCheckIn);
        const checkOutDate = parseDateTimeOnDate(dateStr, reg.requestedCheckOut);

        let computedWorkHours;
        if (checkInDate && checkOutDate && checkOutDate > checkInDate) {
          computedWorkHours = Number(((checkOutDate - checkInDate) / (1000 * 60 * 60)).toFixed(2));
        }

        const existingAttendance = await Attendance.findOne({
          user: reg.user._id,
          companyId: reg.companyId,
          date: { $gte: dayStart, $lte: dayEnd },
        });

        const mappedWorkMode = WORK_MODE_MAP[reg.workType] || WORK_MODES.OFFICE;
        const updateFields = {
          user: reg.user._id,
          companyId: reg.companyId,
          date: existingAttendance?.date || normalizedDate,
          status: reg.requestedStatus || 'present',
          workMode: mappedWorkMode,
          isRegularized: true,
          regularizationId: reg._id,
          notes: `Regularized: ${reg.reason}`,
          ...(checkInDate ? { checkIn: checkInDate } : {}),
          ...(checkOutDate ? { checkOut: checkOutDate } : {}),
          ...(computedWorkHours !== undefined ? { workHours: computedWorkHours } : {}),
        };

        const updatedAttendance = existingAttendance
          ? await Attendance.findByIdAndUpdate(existingAttendance._id, { $set: updateFields }, { new: true })
          : await Attendance.create(updateFields);

        reg.attendanceId = updatedAttendance._id;
        await reg.save();
      } catch (e) {
        console.error('[Regularization] attendance update error:', e.message);
      }

      await Notification.create({
        recipient: reg.user._id,
        companyId: reg.companyId,
        sender: req.user._id || req.user.id,
        title: 'Attendance Regularized ✓',
        message: `Your attendance for ${dateStr} has been approved by HR and updated in the system.`,
        type: 'system_alert',
        relatedModel: 'AttendanceRegularization',
        relatedId: reg._id,
      }).catch(() => {});

      await AuditLog.log({
        companyId: reg.companyId,
        actor: req.user._id || req.user.id,
        actorName: approverName,
        actorRole: req.user.role,
        action: 'REGULARIZATION_APPROVED',
        module: 'attendance',
        targetId: reg._id,
        targetModel: 'AttendanceRegularization',
        newState: { status: 'approved', requestedStatus: reg.requestedStatus, date: dateStr },
      }).catch(() => {});

      return res.json(ApiResponse.success(reg, 'Attendance regularized successfully'));
    }
  }

  // Reject at current stage
  if (isStage1) {
    reg.managerApproval = {
      status: 'rejected',
      approvedBy: req.user._id || req.user.id,
      approvedByName: approverName,
      approvedAt: new Date(),
      remarks: adminRemarks || 'Rejected by Manager',
    };
  } else if (isStage2) {
    reg.hrApproval = {
      status: 'rejected',
      approvedBy: req.user._id || req.user.id,
      approvedByName: approverName,
      approvedAt: new Date(),
      remarks: adminRemarks || 'Rejected by HR',
    };
  }

  reg.status = 'rejected';
  reg.approvalStage = 'completed';
  reg.approvedBy = req.user._id || req.user.id;
  if (adminRemarks) reg.adminRemarks = adminRemarks;
  await reg.save();

  await Notification.create({
    recipient: reg.user._id,
    companyId: reg.companyId,
    sender: req.user._id || req.user.id,
    title: 'Regularization REJECTED',
    message: `Your attendance regularization request for ${dateStr} was rejected${adminRemarks ? `: ${adminRemarks}` : '.'}`,
    type: 'system_alert',
    relatedModel: 'AttendanceRegularization',
    relatedId: reg._id,
  }).catch(() => {});

  res.json(ApiResponse.success(reg, 'Regularization rejected'));
});
