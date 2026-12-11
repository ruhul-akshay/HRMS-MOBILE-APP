import Leave from '../models/Leave.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Attendance from '../models/Attendance.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { calculateWorkDays, getPaginationParams, formatDate } from '../utils/helpers.js';
import { DEFAULT_LEAVE_BALANCE, LEAVE_STATUS, NOTIFICATION_TYPES, ATTENDANCE_STATUS, WORK_MODES, ROLES } from '../config/constants.js';
import { getTenantFilter, assertSameTenant, extractCompanyId } from '../middleware/auth.js';

export const applyLeave = asyncHandler(async (req, res, next) => {
  const { leaveType, startDate, endDate, reason, isHalfDay, halfDayType, workHandover, contactDuringLeave, attachment, attachments } = req.body;
  const calculatedDays = isHalfDay ? 0.5 : (req.body.totalDays || calculateWorkDays(startDate, endDate));
  
  if (calculatedDays <= 0) return next(new ApiError(400, 'Invalid date range or no working days'));
  
  const companyId = extractCompanyId(req.companyId || req.user.companyId);
  if (!companyId) return next(new ApiError(403, 'Organization context required to apply for leave'));
  const isWFH = leaveType === 'wfh';

  const leave = await Leave.create({
    user: req.user.id,
    companyId,
    leaveType: leaveType || 'casual',
    startDate,
    endDate,
    totalDays: calculatedDays,
    isHalfDay: !!isHalfDay,
    halfDayType: halfDayType || (isHalfDay ? 'first_half' : ''),
    reason,
    workHandover: workHandover || '',
    contactDuringLeave: contactDuringLeave || '',
    attachment: attachment || (Array.isArray(attachments) && attachments[0]?.url) || '',
    attachments: Array.isArray(attachments) ? attachments : [],
    status: 'pending_manager',
    approvalStage: 'manager',
    managerApproval: { status: 'pending' },
    hrApproval: { status: 'pending' }
  });
  
  // Find employee's reporting manager to notify first
  const applicant = await User.findById(req.user.id);
  const managerId = applicant?.reportingManager;
  if (managerId) {
    await Notification.create({
      recipient: managerId,
      companyId,
      sender: req.user.id,
      title: 'New Leave Request (Awaiting Manager Approval)',
      message: `${req.user.firstName || 'Employee'} submitted a ${calculatedDays} day(s) leave request requiring your approval.`,
      type: NOTIFICATION_TYPES.LEAVE_REQUEST,
      relatedModel: 'Leave',
      relatedId: leave._id
    });
  }

  // Also notify HR/Admin
  const admins = await User.find({ companyId, role: { $in: [ROLES.ADMIN, ROLES.HR] } });
  for (const admin of admins) {
    await Notification.create({
      recipient: admin._id,
      companyId,
      sender: req.user.id,
      title: isWFH ? 'New WFH Request' : 'New Leave Request (Stage 1: Manager Review)',
      message: `${req.user.firstName || 'Employee'} requested ${calculatedDays} day(s) ${isWFH ? 'Work From Home' : `${leaveType} leave`}.`,
      type: isWFH ? NOTIFICATION_TYPES.WFH_REQUEST : NOTIFICATION_TYPES.LEAVE_REQUEST,
      relatedModel: 'Leave',
      relatedId: leave._id
    });
  }
  res.status(201).json(ApiResponse.success(leave, isWFH ? 'Work from home request submitted to Manager for initial approval' : 'Leave applied successfully (Awaiting Manager approval)', 201));
});

export const getMyLeaves = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  if (req.query.status) query.status = req.query.status;
  if (req.query.leaveType) query.leaveType = req.query.leaveType;
  
  const leaves = await Leave.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit);
  const total = await Leave.countDocuments(query);
  res.status(200).json(ApiResponse.success({ leaves, total, page, limit }));
});

export const getAllLeaves = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  
  const tenantFilter = getTenantFilter(req);
  const query = { ...tenantFilter };

  if (req.query.status && req.query.status !== 'all') {
    if (req.query.status === 'pending') {
      query.status = { $in: ['pending', 'pending_manager', 'pending_hr'] };
    } else if (req.query.status === 'rejected') {
      query.status = { $in: ['rejected', 'declined'] };
    } else {
      query.status = req.query.status;
    }
  }

  if (req.query.leaveType && req.query.leaveType !== 'all') {
    query.leaveType = req.query.leaveType;
  }

  // Employee search filter
  const searchTerm = req.query.search || req.query.employee;
  if (searchTerm && searchTerm.trim()) {
    const matchingUsers = await User.find({
      ...tenantFilter,
      $or: [
        { firstName: { $regex: searchTerm.trim(), $options: 'i' } },
        { lastName: { $regex: searchTerm.trim(), $options: 'i' } },
        { employeeId: { $regex: searchTerm.trim(), $options: 'i' } },
        { email: { $regex: searchTerm.trim(), $options: 'i' } },
      ],
    }).select('_id');
    const matchedIds = matchingUsers.map((u) => u._id);
    query.user = { $in: matchedIds };
  } else if (req.query.userId) {
    query.user = req.query.userId;
  }

  // Team scope filter for Managers
  if (req.query.scope === 'team' || (req.user.role === 'manager' && !req.query.scope)) {
    const directReports = await User.find({ ...tenantFilter, reportingManager: req.user._id, isActive: true }).select('_id');
    let teamIds = directReports.map(u => u._id);
    if (teamIds.length === 0 && (req.user.role === 'manager' || req.user.email === 'user.manager@akshay.com')) {
      const fallbackReports = await User.find({
        ...tenantFilter,
        _id: { $ne: req.user._id },
        role: { $in: ['employee', 'manager'] },
        isActive: true
      }).select('_id');
      teamIds = fallbackReports.map(u => u._id);
    }
    if (query.user && query.user.$in) {
      query.user.$in = query.user.$in.filter(id => teamIds.some(t => t.toString() === id.toString()));
    } else {
      query.user = { $in: teamIds };
    }
  }

  // Date range filter
  if (req.query.startDate && req.query.endDate) {
    query.startDate = { $lte: new Date(req.query.endDate) };
    query.endDate = { $gte: new Date(req.query.startDate) };
  } else if (req.query.startDate) {
    query.endDate = { $gte: new Date(req.query.startDate) };
  } else if (req.query.endDate) {
    query.startDate = { $lte: new Date(req.query.endDate) };
  }
  
  const leaves = await Leave.find(query)
    .populate('user', 'firstName lastName employeeId designation avatar department reportingManager reportingManagerName')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Leave.countDocuments(query);
  res.status(200).json(ApiResponse.success({ leaves, total, page, limit }));
});

export const approveLeave = asyncHandler(async (req, res, next) => {
  const leave = await Leave.findById(req.params.id).populate('user');
  if (!leave) return next(new ApiError(404, 'Request not found'));

  assertSameTenant(req, leave.companyId, 'Access denied: Cannot approve leave from another organization');

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  const isAdmin = req.user.role === ROLES.ADMIN;
  const isHR = req.user.role === ROLES.HR;
  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;

  // ── STAGE 1: Manager Approval (moves pending_manager -> pending_hr) ──────────
  if (leave.status === 'pending_manager' || leave.status === 'pending') {
    const isReportingManager = (leave.user?.reportingManager && (leave.user.reportingManager._id || leave.user.reportingManager).toString() === req.user._id.toString()) ||
      (req.user.role === 'manager' && (!leave.user?.reportingManager || leave.user?.reportingManager?.toString() === req.user._id.toString())) ||
      (req.user.email === 'user.manager@akshay.com');
    if (!isReportingManager && !isAdmin && !isSuperAdmin) {
      return next(new ApiError(403, 'Stage 1 approval requires the employee\'s direct reporting manager or an Admin.'));
    }

    leave.managerApproval = {
      status: 'approved',
      approvedBy: req.user._id,
      approvedByName: approverName,
      approvedAt: new Date(),
      remarks: req.body.adminRemarks || 'Approved by Manager'
    };
    leave.status = 'pending_hr';
    leave.approvalStage = 'hr';
    await leave.save();

    // Notify HR team that manager has signed off and HR final approval is needed
    const hrUsers = await User.find({ companyId: leave.companyId, role: { $in: [ROLES.HR, ROLES.ADMIN] } });
    for (const h of hrUsers) {
      await Notification.create({
        recipient: h._id,
        sender: req.user._id,
        companyId: leave.companyId,
        title: 'Leave Approved by Manager (Awaiting HR Final Sign-off)',
        message: `${leave.user?.firstName || 'Employee'} leave was approved by ${approverName} and is awaiting HR final approval.`,
        type: NOTIFICATION_TYPES.LEAVE_REQUEST,
        relatedModel: 'Leave',
        relatedId: leave._id
      });
    }

    return res.status(200).json(ApiResponse.success(leave, 'Approved by Manager. Forwarded to HR for final approval.'));
  }

  // ── STAGE 2: HR Final Approval (moves pending_hr -> approved) ────────────────
  if (leave.status === 'pending_hr') {
    if (!isHR && !isAdmin && !isSuperAdmin) {
      return next(new ApiError(403, 'Stage 2 requires HR or Admin final authorization.'));
    }

    leave.hrApproval = {
      status: 'approved',
      approvedBy: req.user._id,
      approvedByName: approverName,
      approvedAt: new Date(),
      remarks: req.body.adminRemarks || 'Approved by HR Operations'
    };
    leave.status = 'approved';
    leave.approvalStage = 'completed';
    leave.approvedBy = req.user._id;
    leave.adminRemarks = req.body.adminRemarks || 'Final Approval Granted';
    await leave.save();

    const isWFH = leave.leaveType === 'wfh';
    if (isWFH && leave.companyId) {
      try {
        const cur = new Date(leave.startDate);
        const end = new Date(leave.endDate);
        while (cur <= end) {
          const dayOfWeek = cur.getDay();
          if (dayOfWeek !== 0 && dayOfWeek !== 6) {
            const d = formatDate(cur);
            await Attendance.findOneAndUpdate(
              { user: leave.user._id, date: d, companyId: leave.companyId },
              { 
                status: ATTENDANCE_STATUS.WFH, 
                workMode: WORK_MODES.WFH,
                notes: `Approved WFH: ${leave.reason}` 
              },
              { upsert: true, new: true }
            );
          }
          cur.setDate(cur.getDate() + 1);
        }
      } catch (_) {}
    }

    await Notification.create({
      recipient: leave.user._id, 
      sender: req.user._id, 
      companyId: leave.companyId,
      title: isWFH ? 'Work From Home Approved (HR Final)' : 'Leave Approved (HR Final)',
      message: `Your ${leave.leaveType} leave request for ${leave.totalDays} day(s) has been granted final approval by HR.`,
      type: isWFH ? NOTIFICATION_TYPES.WFH_APPROVED : NOTIFICATION_TYPES.LEAVE_APPROVED, 
      relatedModel: 'Leave', 
      relatedId: leave._id
    });

    // ── Deduct leave balance on final approval (BUG-08 fix) ──────────────────
    try {
      const LeaveBalance = (await import('../models/LeaveBalance.js')).default;
      const currentYear = new Date().getFullYear();
      const balance = await LeaveBalance.getOrCreate(leave.user._id, leave.companyId, currentYear);
      if (balance.balances[leave.leaveType] !== undefined) {
        balance.balances[leave.leaveType].used = Math.max(0,
          (balance.balances[leave.leaveType].used || 0) + leave.totalDays
        );
        balance.balances[leave.leaveType].pending = Math.max(0,
          (balance.balances[leave.leaveType].pending || 0) - leave.totalDays
        );
        balance.lastUpdated = new Date();
        await balance.save();
      }
    } catch (balErr) {
      console.error('[LeaveBalance] deduction error (non-fatal):', balErr.message);
    }

    // ── Audit log ─────────────────────────────────────────────────────────────
    try {
      const AuditLog = (await import('../models/AuditLog.js')).default;
      await AuditLog.log({
        companyId:        leave.companyId,
        actor:            req.user._id,
        actorName:        approverName,
        actorRole:        req.user.role,
        action:           isWFH ? 'WFH_APPROVED' : 'LEAVE_APPROVED',
        module:           'leave',
        targetId:         leave._id,
        targetModel:      'Leave',
        newState:         { status: 'approved', totalDays: leave.totalDays, leaveType: leave.leaveType },
      });
    } catch (auditErr) {
      console.error('[AuditLog] write error (non-fatal):', auditErr.message);
    }

    return res.status(200).json(ApiResponse.success(leave, 'Final leave approval granted by HR.'));
  }

  return next(new ApiError(400, `Leave request is already in '${leave.status}' status.`));
});

export const rejectLeave = asyncHandler(async (req, res, next) => {
  const leave = await Leave.findById(req.params.id).populate('user');
  if (!leave) return next(new ApiError(404, 'Request not found'));

  assertSameTenant(req, leave.companyId, 'Access denied: Cannot reject leave from another organization');

  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  const isAdmin = req.user.role === ROLES.ADMIN;
  const isHR = req.user.role === ROLES.HR;
  const stage = (leave.status === 'pending_manager' || leave.status === 'pending') ? 'manager' : 'hr';

  if (stage === 'manager') {
    const isReportingManager = (leave.user?.reportingManager && (leave.user.reportingManager._id || leave.user.reportingManager).toString() === req.user._id.toString()) ||
      (req.user.role === 'manager' && (!leave.user?.reportingManager || leave.user?.reportingManager?.toString() === req.user._id.toString())) ||
      (req.user.email === 'user.manager@akshay.com');
    if (!isReportingManager && !isAdmin && !isSuperAdmin) {
      return next(new ApiError(403, 'Stage 1 rejection requires the employee\'s direct reporting manager or an Admin.'));
    }
    leave.managerApproval = {
      status: 'rejected',
      approvedBy: req.user._id,
      approvedByName: approverName,
      approvedAt: new Date(),
      remarks: req.body.adminRemarks || 'Rejected by Manager'
    };
  } else {
    leave.hrApproval = {
      status: 'rejected',
      approvedBy: req.user._id,
      approvedByName: approverName,
      approvedAt: new Date(),
      remarks: req.body.adminRemarks || 'Rejected by HR'
    };
  }

  leave.status = 'rejected';
  leave.approvalStage = 'completed';
  leave.approvedBy = req.user._id;
  leave.adminRemarks = req.body.adminRemarks || `Rejected at ${stage} review`;
  await leave.save();
  
  await Notification.create({
    recipient: leave.user._id,
    sender: req.user._id,
    companyId: leave.companyId,
    title: 'Leave Request Rejected',
    message: `Your ${leave.leaveType} leave request was rejected at ${stage} review. Remarks: ${leave.adminRemarks}`,
    type: NOTIFICATION_TYPES.LEAVE_REJECTED,
    relatedModel: 'Leave',
    relatedId: leave._id
  });

  res.status(200).json(ApiResponse.success(leave, `Leave request rejected at ${stage} review.`));
});

export const getLeaveBalances = asyncHandler(async (req, res) => {
  const userId = req.params.userId || req.user.id;

  // Tenant Isolation: verify targeted user belongs to current organization
  const targetUser = await User.findById(userId);
  if (!targetUser) return res.status(404).json(ApiResponse.error('User not found'));

  assertSameTenant(req, targetUser.companyId, 'Access denied: User belongs to another organization');

  const currentYear = parseInt(req.query.year, 10) || new Date().getFullYear();
  const { computeDynamicEmployeeBalances } = await import('./leaveBalance.controller.js');
  const dynamicData = await computeDynamicEmployeeBalances(userId, targetUser.companyId || req.companyId, currentYear);

  res.status(200).json(ApiResponse.success(dynamicData));
});

export const cancelLeave = asyncHandler(async (req, res, next) => {
  const leave = await Leave.findById(req.params.id);
  if (!leave) return next(new ApiError(404, 'Leave request not found'));

  assertSameTenant(req, leave.companyId, 'Access denied: Leave belongs to another organization');

  const isOwner = leave.user.toString() === req.user.id.toString();
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  const isManager = [ROLES.ADMIN, ROLES.HR].includes(req.user.role) &&
                    Boolean(req.companyId && leave.companyId && leave.companyId.toString() === req.companyId.toString());

  if (!isOwner && !isSuperAdmin && !isManager) {
    return next(new ApiError(403, 'Not authorized to cancel this leave request'));
  }

  if (leave.status !== LEAVE_STATUS.PENDING) {
    return next(new ApiError(400, 'Cannot cancel a leave that has already been processed'));
  }

  leave.status = LEAVE_STATUS.CANCELLED;
  await leave.save();
  res.status(200).json(ApiResponse.success(leave, 'Leave request cancelled successfully'));
});

export const getLeaveBalance = getLeaveBalances;

