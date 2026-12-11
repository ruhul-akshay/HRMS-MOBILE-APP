import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { getPaginationParams } from '../utils/helpers.js';
import { getTenantFilter, resolveTenantId } from '../middleware/auth.js';
import EmailService from '../services/email.service.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { recipient: req.user.id };

  if (req.query.unreadOnly === 'true' || req.query.isRead === 'false') {
    query.isRead = false;
  }

  if (req.query.category && req.query.category !== 'All') {
    const cat = req.query.category.toLowerCase();
    if (cat === 'leave') {
      query.$or = [
        { type: { $in: ['leave_request', 'leave_approved', 'leave_rejected', 'wfh_request', 'wfh_approved', 'wfh_rejected'] } },
        { title: { $regex: 'leave|wfh|vacation', $options: 'i' } },
      ];
    } else if (cat === 'loan') {
      query.$or = [
        { type: { $in: ['loan_request', 'loan_approved', 'loan_rejected'] } },
        { title: { $regex: 'loan|advance', $options: 'i' } },
      ];
    } else if (cat === 'system') {
      query.$or = [
        { type: { $in: ['system_alert', 'announcement', 'broadcast', 'urgent', 'policy'] } },
        { title: { $regex: 'system|policy|maintenance|alert|announcement|broadcast', $options: 'i' } },
      ];
    } else if (cat === 'approvals' || cat === 'approval') {
      query.$or = [
        { type: { $in: ['approval_request', 'approval_approved', 'approval_rejected', 'leave_request', 'outduty_request'] } },
        { title: { $regex: 'approval|approved|review|sign-off|endorsed', $options: 'i' } },
      ];
    }
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query)
      .populate('sender', 'firstName lastName avatar role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(query),
    Notification.countDocuments({ recipient: req.user.id, isRead: false }),
  ]);

  res.status(200).json(ApiResponse.success({
    notifications,
    total,
    unreadCount,
    page,
    limit,
  }));
});

export const markAsRead = asyncHandler(async (req, res, next) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id },
    { isRead: true },
    { new: true }
  );
  if (!notification) return next(new ApiError(404, 'Notification not found'));
  res.status(200).json(ApiResponse.success(notification, 'Notification marked as read'));
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true });
  res.status(200).json(ApiResponse.success(null, 'All notifications marked as read'));
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ recipient: req.user.id, isRead: false });
  res.status(200).json(ApiResponse.success({ count }));
});

export const deleteNotification = asyncHandler(async (req, res, next) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    recipient: req.user.id,
  });
  if (!notification) return next(new ApiError(404, 'Notification not found'));
  res.status(200).json(ApiResponse.success(null, 'Notification deleted successfully'));
});

export const clearAllNotifications = asyncHandler(async (req, res) => {
  await Notification.deleteMany({ recipient: req.user.id });
  res.status(200).json(ApiResponse.success(null, 'All notifications cleared successfully'));
});

/**
 * @desc    Push notification from Admin / HR to All, Department, or Specific Employees
 * @route   POST /api/v1/notifications/push
 * @access  Admin, HR, Super Admin
 */
export const pushNotification = asyncHandler(async (req, res, next) => {
  const {
    title,
    message,
    target = 'all', // 'all' | 'department' | 'individual' | 'role'
    departmentId,
    recipientIds,
    recipientId,
    targetRole,
    type = 'broadcast',
    priority = 'medium',
    sendEmail = false,
  } = req.body;

  if (!title?.trim() || !message?.trim()) {
    return next(new ApiError(400, 'Title and Message are required'));
  }

  const tenantFilter = getTenantFilter(req);
  const isSuperAdmin = req.user?.role === 'super_admin';
  const companyId = resolveTenantId(req, { required: !isSuperAdmin });

  // Base query: active employees within company tenant
  const userQuery = {
    ...tenantFilter,
    isActive: { $ne: false },
  };

  if (target === 'department') {
    if (!departmentId) {
      return next(new ApiError(400, 'Please select a department'));
    }
    userQuery.department = departmentId;
  } else if (target === 'individual' || target === 'specific') {
    const rawIds = Array.isArray(recipientIds)
      ? recipientIds
      : recipientId
      ? [recipientId]
      : [];
    const validIds = rawIds.filter(Boolean);
    if (validIds.length === 0) {
      return next(new ApiError(400, 'Please select at least one employee recipient'));
    }
    userQuery._id = { $in: validIds };
  } else if (target === 'role') {
    if (!targetRole) {
      return next(new ApiError(400, 'Please specify a target role'));
    }
    userQuery.role = targetRole;
  }
  // If target === 'all', userQuery selects all active employees in the company

  const recipients = await User.find(userQuery).select('_id email firstName lastName');

  if (!recipients || recipients.length === 0) {
    return next(new ApiError(404, 'No active employees found matching the specified audience'));
  }

  const senderId = req.user._id || req.user.id;
  const docs = recipients.map((emp) => ({
    recipient: emp._id,
    companyId: companyId || emp.companyId,
    sender: senderId,
    title: title.trim(),
    message: message.trim(),
    type: type || (priority === 'urgent' ? 'urgent' : 'broadcast'),
    priority: priority || 'medium',
    targetAudience: target,
    targetDepartment: target === 'department' ? departmentId : undefined,
    isRead: false,
  }));

  await Notification.insertMany(docs);

  // Optional background email broadcast if enabled
  if (sendEmail) {
    const senderName = `${req.user.firstName || 'HR'} ${req.user.lastName || 'Admin'}`.trim();
    recipients.forEach((emp) => {
      if (emp.email) {
        EmailService.sendGeneral({
          to: emp.email,
          subject: title.trim(),
          content: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E2E8F0; border-radius: 8px;">
              <h2 style="color: #1E293B; margin-bottom: 12px;">${title.trim()}</h2>
              <p style="font-size: 15px; color: #334155; line-height: 1.6;">Hi <strong>${emp.firstName || 'Team Member'}</strong>,</p>
              <div style="background-color: #F8FAFC; border-left: 4px solid #3B82F6; padding: 14px; margin: 16px 0; border-radius: 4px; font-size: 14px; color: #1E293B; line-height: 1.6;">
                ${message.trim().replace(/\n/g, '<br/>')}
              </div>
              <p style="font-size: 12px; color: #94A3B8; margin-top: 24px;">Sent by ${senderName} via ASTPL HRMS Portal</p>
            </div>
          `,
        }).catch((err) => console.warn('[pushNotification] email dispatch skipped:', err.message));
      }
    });
  }

  res.status(201).json(
    ApiResponse.success(
      {
        count: recipients.length,
        target,
        title: title.trim(),
        message: message.trim(),
        priority,
        type,
      },
      `Notification sent to ${recipients.length} employee(s)`,
      201
    )
  );
});

/**
 * @desc    Get broadcast / push history for Admin & HR
 * @route   GET /api/v1/notifications/sent-history
 * @access  Admin, HR, Super Admin
 */
export const getSentNotificationHistory = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  const { limit, skip } = getPaginationParams(req.query);

  const filter = {
    sender: { $exists: true, $ne: null },
  };

  if (tenantFilter.companyId) {
    try {
      filter.companyId = new mongoose.Types.ObjectId(tenantFilter.companyId.toString());
    } catch (_) {
      filter.companyId = tenantFilter.companyId;
    }
  }

  const history = await Notification.aggregate([
    { $match: filter },
    {
      $group: {
        _id: {
          title: '$title',
          sender: '$sender',
          createdAtFormatted: {
            $dateToString: { format: '%Y-%m-%d %H:%M', date: '$createdAt' },
          },
        },
        message: { $first: '$message' },
        type: { $first: '$type' },
        priority: { $first: '$priority' },
        targetAudience: { $first: '$targetAudience' },
        totalSent: { $sum: 1 },
        readCount: {
          $sum: { $cond: [{ $eq: ['$isRead', true] }, 1, 0] },
        },
        createdAt: { $max: '$createdAt' },
      },
    },
    { $sort: { createdAt: -1 } },
    { $skip: skip },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: '_id.sender',
        foreignField: '_id',
        as: 'senderInfo',
      },
    },
    {
      $project: {
        _id: 1,
        id: {
          $concat: [
            { $ifNull: ['$_id.title', 'broadcast'] },
            '_',
            { $ifNull: ['$_id.createdAtFormatted', ''] },
            '_',
            { $toString: { $ifNull: ['$_id.sender', 'system'] } },
          ],
        },
        title: '$_id.title',
        message: 1,
        type: 1,
        priority: 1,
        targetAudience: 1,
        totalSent: 1,
        readCount: 1,
        createdAt: 1,
        sender: {
          $arrayElemAt: [
            {
              $map: {
                input: '$senderInfo',
                as: 's',
                in: { firstName: '$$s.firstName', lastName: '$$s.lastName', email: '$$s.email' },
              },
            },
            0,
          ],
        },
      },
    },
  ]);

  res.status(200).json(ApiResponse.success(history));
});
