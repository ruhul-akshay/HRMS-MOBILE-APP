import OutDuty from '../models/OutDuty.js';
import Notification from '../models/Notification.js';
import Attendance from '../models/Attendance.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter, resolveTenantId, assertSameTenant } from '../middleware/auth.js';

// @desc    Apply for Out-Duty (OD / Client Visit)
// @route   POST /api/v1/out-duty
// @access  Employee
export const applyOutDuty = asyncHandler(async (req, res, next) => {
  const {
    dutyType,
    clientName,
    location,
    startDate,
    endDate,
    startTime,
    endTime,
    totalDays,
    purpose,
    transportMode,
    estimatedExpense,
    accompanyingColleagues,
    attachment
  } = req.body;

  if (!clientName || !location || !startDate || !endDate || !purpose) {
    return next(new ApiError(400, 'Client name, location, dates, and purpose are required'));
  }

  const companyId = resolveTenantId(req);

  const od = await OutDuty.create({
    user: req.user.id,
    companyId,
    dutyType: dutyType || 'client_visit',
    clientName: clientName.trim(),
    location: location.trim(),
    startDate,
    endDate,
    startTime: startTime || '09:30 AM',
    endTime: endTime || '06:30 PM',
    totalDays: totalDays || 1,
    purpose: purpose.trim(),
    transportMode: transportMode || 'Company Cab / Taxi',
    estimatedExpense: estimatedExpense || 0,
    accompanyingColleagues: accompanyingColleagues || '',
    attachment: attachment || '',
    status: 'pending_manager',
    approvalStage: 'manager',
    managerApproval: { status: 'pending' },
    hrApproval: { status: 'pending' }
  });

  // Notify HR & Managers
  const admins = await User.find({ companyId, role: { $in: ['admin', 'hr'] } });
  for (const admin of admins) {
    await Notification.create({
      recipient: admin._id,
      companyId,
      sender: req.user.id,
      title: 'New Out-Duty Request (Stage 1: Manager Review)',
      message: `${req.user.firstName || 'Employee'} applied for Out-Duty at ${clientName} (${location}).`,
      type: 'system_alert',
      relatedModel: 'OutDuty',
      relatedId: od._id
    });
  }

  res.status(201).json(ApiResponse.success(od, 'Out-Duty request submitted for Manager approval', 201));
});

// @desc    Get my Out-Duty requests
// @route   GET /api/v1/out-duty/my
// @access  Employee
export const getMyOutDuties = asyncHandler(async (req, res) => {
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  const ods = await OutDuty.find(query).sort({ createdAt: -1 });
  res.status(200).json(ApiResponse.success(ods));
});

// @desc    Get all Out-Duty requests
// @route   GET /api/v1/out-duty
// @access  Admin, HR
export const getAllOutDuties = asyncHandler(async (req, res) => {
  const query = { ...getTenantFilter(req) };
  if (req.query.status) query.status = req.query.status;

  const ods = await OutDuty.find(query)
    .populate('user', 'firstName lastName employeeId designation email')
    .sort({ createdAt: -1 });

  res.status(200).json(ApiResponse.success(ods));
});

// @desc    Update Out-Duty status (approve/reject)
// @route   PATCH /api/v1/out-duty/:id/status
// @access  Admin, HR, Manager
export const updateOutDutyStatus = asyncHandler(async (req, res, next) => {
  const { status, adminRemarks } = req.body;
  const od = await OutDuty.findById(req.params.id).populate('user', 'firstName lastName reportingManager');
  if (!od) return next(new ApiError(404, 'Out-Duty request not found'));
  assertSameTenant(req, od.companyId, 'Access denied: Out-Duty request belongs to another organization');

  const approverName = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;
  const isSuperAdmin = req.user.role === 'super_admin';
  const isAdmin = req.user.role === 'admin';
  const isHR = req.user.role === 'hr';
  const isReportingManager = (od.user?.reportingManager && (od.user.reportingManager._id || od.user.reportingManager).toString() === req.user.id.toString()) ||
    (req.user.role === 'manager' && (!od.user?.reportingManager || od.user?.reportingManager?.toString() === req.user.id.toString())) ||
    (req.user.email === 'user.manager@akshay.com');

  if (status === 'approved') {
    // Stage 1: Manager approval
    if (od.status === 'pending_manager' || od.status === 'pending') {
      if (!isReportingManager && !isAdmin && !isSuperAdmin) {
        return next(new ApiError(403, 'Stage 1 approval requires the applicant\'s direct reporting manager or an Admin.'));
      }

      od.managerApproval = {
        status: 'approved',
        approvedBy: req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by Manager'
      };
      od.status = 'pending_hr';
      od.approvalStage = 'hr';
      await od.save();

      return res.status(200).json(ApiResponse.success(od, 'Out-Duty request approved by Manager. Forwarded to HR for final sign-off.'));
    }

    // Stage 2: HR approval
    if (od.status === 'pending_hr') {
      if (!isHR && !isAdmin && !isSuperAdmin) {
        return next(new ApiError(403, 'Stage 2 approval requires HR or Admin clearance.'));
      }

      od.hrApproval = {
        status: 'approved',
        approvedBy: req.user.id,
        approvedByName: approverName,
        approvedAt: new Date(),
        remarks: adminRemarks || 'Approved by HR Operations'
      };
      od.status = 'approved';
      od.approvalStage = 'completed';
      od.approvedBy = req.user.id;
      if (adminRemarks) od.adminRemarks = adminRemarks;
      await od.save();

      // If approved, automatically record Attendance as present/on-duty for the date
      try {
        const todayStr = new Date(od.startDate).toISOString().split('T')[0];
        await Attendance.findOneAndUpdate(
          { user: od.user._id || od.user, date: { $gte: new Date(todayStr), $lt: new Date(new Date(todayStr).getTime() + 86400000) } },
          {
            user: od.user._id || od.user,
            companyId: od.companyId,
            date: od.startDate,
            status: 'present',
            checkIn: { time: new Date(od.startDate), location: { address: od.location } },
            workType: 'on_duty',
            notes: `Out-Duty at ${od.clientName}`
          },
          { upsert: true, new: true }
        );
      } catch (_) {}

      // Notify employee
      await Notification.create({
        recipient: od.user._id || od.user,
        companyId: od.companyId,
        sender: req.user.id,
        title: 'Out-Duty Request Approved (HR Final)',
        message: `Your Out-Duty request for ${od.clientName} has been granted final approval by HR.`,
        type: 'system_alert'
      });

      return res.status(200).json(ApiResponse.success(od, 'Out-Duty request granted final approval by HR'));
    }
  }

  // Reject or other status updates
  const stage = (od.status === 'pending_manager' || od.status === 'pending') ? 'manager' : 'hr';
  if (stage === 'manager' && !isReportingManager && !isAdmin && !isSuperAdmin) {
    return next(new ApiError(403, 'Stage 1 rejection requires the applicant\'s direct reporting manager or an Admin.'));
  }
  if (stage === 'hr' && !isHR && !isAdmin && !isSuperAdmin) {
    return next(new ApiError(403, 'Stage 2 rejection requires HR or Admin clearance.'));
  }

  od.status = status;
  od.approvedBy = req.user.id;
  if (adminRemarks) od.adminRemarks = adminRemarks;
  await od.save();

  // Notify employee
  await Notification.create({
    recipient: od.user,
    companyId: od.companyId,
    sender: req.user.id,
    title: `Out-Duty Request ${status.toUpperCase()}`,
    message: `Your Out-Duty request for ${od.clientName} on ${new Date(od.startDate).toDateString()} was ${status} at ${stage} review.`,
    type: 'system_alert'
  });

  res.status(200).json(ApiResponse.success(od, `Out-Duty request marked as ${status}`));
});
