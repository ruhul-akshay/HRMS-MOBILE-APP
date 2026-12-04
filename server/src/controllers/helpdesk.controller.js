import HelpdeskTicket from '../models/HelpdeskTicket.js';
import User from '../models/User.js';
import Company from '../models/Company.js';
import Notification from '../models/Notification.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ROLES, TICKET_STATUS, TICKET_PRIORITY, NOTIFICATION_TYPES } from '../config/constants.js';
import { getTenantFilter } from '../middleware/auth.js';
import { getPaginationParams } from '../utils/helpers.js';

/**
 * POST /api/v1/helpdesk/tickets
 * Employee creates an HR Helpdesk query/request
 */
export const createTicket = asyncHandler(async (req, res, next) => {
  const { category, priority, subject, description, attachments } = req.body;

  let companyId = req.companyId || req.user.companyId?._id || req.user.companyId;
  if (!companyId) {
    const fallbackCompany = (await Company.findOne({ status: 'active' })) || (await Company.findOne({}));
    companyId = fallbackCompany?._id;
  }

  if (!companyId) {
    return next(new ApiError(400, 'Company context required to create a helpdesk ticket'));
  }

  const ticket = await HelpdeskTicket.create({
    companyId,
    employee: req.user.id,
    category: category || 'general',
    priority: priority || TICKET_PRIORITY.MEDIUM,
    subject,
    description,
    attachments: Array.isArray(attachments) ? attachments : [],
    status: TICKET_STATUS.OPEN,
  });

  // Notify HR and Admin users in the company
  const managers = await User.find({
    companyId,
    role: { $in: [ROLES.ADMIN, ROLES.HR] },
    isActive: true,
  });

  for (const manager of managers) {
    await Notification.create({
      recipient: manager._id,
      companyId,
      sender: req.user.id,
      title: `New Query #${ticket.ticketNumber}`,
      message: `${req.user.firstName || 'Employee'} (${req.user.employeeId || 'Staff'}) submitted: "${ticket.subject}" [Priority: ${ticket.priority.toUpperCase()}]`,
      type: NOTIFICATION_TYPES.TICKET_CREATED,
      relatedModel: 'HelpdeskTicket',
      relatedId: ticket._id,
    }).catch((err) => console.warn('[Helpdesk] Notification create error:', err));
  }

  const populated = await HelpdeskTicket.findById(ticket._id)
    .populate('employee', 'firstName lastName employeeId email avatar department designation')
    .populate('assignedTo', 'firstName lastName email avatar');

  res.status(201).json(ApiResponse.success(populated, 'HR Helpdesk ticket created successfully', 201));
});

/**
 * GET /api/v1/helpdesk/tickets/my-tickets
 * Employee views their own submitted queries with status & history
 */
export const getMyTickets = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const { status, category, priority, search } = req.query;

  const query = { employee: req.user.id };

  if (status && status !== 'all') {
    query.status = status;
  }
  if (category && category !== 'all') {
    query.category = category;
  }
  if (priority && priority !== 'all') {
    query.priority = priority;
  }
  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { subject: { $regex: s, $options: 'i' } },
      { ticketNumber: { $regex: s, $options: 'i' } },
      { description: { $regex: s, $options: 'i' } },
    ];
  }

  const tickets = await HelpdeskTicket.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('assignedTo', 'firstName lastName email avatar role')
    .populate('resolvedBy', 'firstName lastName email');

  const total = await HelpdeskTicket.countDocuments(query);

  res.status(200).json(
    ApiResponse.success(
      {
        tickets,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
      'My tickets retrieved successfully'
    )
  );
});

/**
 * GET /api/v1/helpdesk/tickets
 * HR / Admin / Super Admin view organization tickets
 */
export const getCompanyTickets = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const { status, category, priority, assignedTo, employeeId, search } = req.query;

  const tenantFilter = getTenantFilter(req);
  const query = { ...tenantFilter };

  if (status && status !== 'all') {
    query.status = status;
  }
  if (category && category !== 'all') {
    query.category = category;
  }
  if (priority && priority !== 'all') {
    query.priority = priority;
  }
  if (assignedTo && assignedTo !== 'all') {
    if (assignedTo === 'unassigned') {
      query.assignedTo = null;
    } else {
      query.assignedTo = assignedTo;
    }
  }
  if (employeeId) {
    query.employee = employeeId;
  }
  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { subject: { $regex: s, $options: 'i' } },
      { ticketNumber: { $regex: s, $options: 'i' } },
      { description: { $regex: s, $options: 'i' } },
    ];
  }

  const tickets = await HelpdeskTicket.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('employee', 'firstName lastName employeeId email avatar department designation')
    .populate('assignedTo', 'firstName lastName email avatar role')
    .populate('resolvedBy', 'firstName lastName email')
    .populate('companyId', 'name');

  const total = await HelpdeskTicket.countDocuments(query);

  res.status(200).json(
    ApiResponse.success(
      {
        tickets,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
      'Organization tickets retrieved successfully'
    )
  );
});

/**
 * GET /api/v1/helpdesk/tickets/:id
 * View full ticket details, conversation thread & history
 */
export const getTicketById = asyncHandler(async (req, res, next) => {
  const ticket = await HelpdeskTicket.findById(req.params.id)
    .populate('employee', 'firstName lastName employeeId email avatar department designation')
    .populate('assignedTo', 'firstName lastName email avatar role designation')
    .populate('resolvedBy', 'firstName lastName email')
    .populate('companyId', 'name')
    .populate('responses.sender', 'firstName lastName email avatar role designation');

  if (!ticket) {
    return next(new ApiError(404, 'Helpdesk ticket not found'));
  }

  // Permission validation
  const isSuperAdmin = req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin';
  const isEmployeeOwner = ticket.employee?._id?.toString() === req.user.id?.toString();
  const isCompanyManager =
    (req.user?.role === ROLES.ADMIN || req.user?.role === ROLES.HR) &&
    ticket.companyId?._id?.toString() === req.companyId?.toString();

  if (!isSuperAdmin && !isEmployeeOwner && !isCompanyManager) {
    return next(new ApiError(403, 'You do not have permission to view this ticket'));
  }

  res.status(200).json(ApiResponse.success(ticket, 'Ticket details retrieved successfully'));
});

/**
 * POST /api/v1/helpdesk/tickets/:id/responses
 * Post a reply/message to the ticket thread
 */
export const addResponse = asyncHandler(async (req, res, next) => {
  const { message, attachments } = req.body;
  const ticket = await HelpdeskTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ApiError(404, 'Helpdesk ticket not found'));
  }

  const isSuperAdmin = req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin';
  const isEmployeeOwner = ticket.employee.toString() === req.user.id?.toString();
  const isCompanyManager =
    (req.user?.role === ROLES.ADMIN || req.user?.role === ROLES.HR) &&
    ticket.companyId.toString() === req.companyId?.toString();

  if (!isSuperAdmin && !isEmployeeOwner && !isCompanyManager) {
    return next(new ApiError(403, 'Not authorized to respond to this ticket'));
  }

  const senderRole = req.user?.role || 'employee';

  ticket.responses.push({
    sender: req.user.id,
    senderRole,
    message,
    attachments: Array.isArray(attachments) ? attachments : [],
    createdAt: new Date(),
  });

  // Adaptive Status Transition
  if (senderRole === ROLES.HR || senderRole === ROLES.ADMIN) {
    if (ticket.status === TICKET_STATUS.OPEN) {
      ticket.status = TICKET_STATUS.IN_PROGRESS;
    } else if (ticket.status === TICKET_STATUS.IN_PROGRESS) {
      ticket.status = TICKET_STATUS.WAITING_FOR_EMPLOYEE;
    }
  } else if (isEmployeeOwner) {
    if (ticket.status === TICKET_STATUS.WAITING_FOR_EMPLOYEE) {
      ticket.status = TICKET_STATUS.IN_PROGRESS;
    }
  }

  await ticket.save();

  // Notifications
  if (senderRole === ROLES.HR || senderRole === ROLES.ADMIN) {
    // Notify Employee of HR response
    await Notification.create({
      recipient: ticket.employee,
      companyId: ticket.companyId,
      sender: req.user.id,
      title: `HR Replied to Ticket #${ticket.ticketNumber}`,
      message: `${req.user.firstName || 'HR Officer'} responded: "${message.slice(0, 75)}..."`,
      type: NOTIFICATION_TYPES.TICKET_RESPONDED,
      relatedModel: 'HelpdeskTicket',
      relatedId: ticket._id,
    }).catch(() => {});
  } else {
    // Notify Assigned HR or company managers of Employee response
    const recipients = ticket.assignedTo
      ? [ticket.assignedTo]
      : (
          await User.find({
            companyId: ticket.companyId,
            role: { $in: [ROLES.ADMIN, ROLES.HR] },
            isActive: true,
          })
        ).map((u) => u._id);

    for (const rec of recipients) {
      await Notification.create({
        recipient: rec,
        companyId: ticket.companyId,
        sender: req.user.id,
        title: `Reply on Ticket #${ticket.ticketNumber}`,
        message: `${req.user.firstName || 'Employee'} replied: "${message.slice(0, 75)}..."`,
        type: NOTIFICATION_TYPES.TICKET_RESPONDED,
        relatedModel: 'HelpdeskTicket',
        relatedId: ticket._id,
      }).catch(() => {});
    }
  }

  const updatedTicket = await HelpdeskTicket.findById(ticket._id)
    .populate('employee', 'firstName lastName employeeId email avatar department designation')
    .populate('assignedTo', 'firstName lastName email avatar role')
    .populate('resolvedBy', 'firstName lastName email')
    .populate('responses.sender', 'firstName lastName email avatar role designation');

  res.status(200).json(ApiResponse.success(updatedTicket, 'Response sent successfully'));
});

/**
 * PATCH /api/v1/helpdesk/tickets/:id/status
 * HR / Admin updates ticket status (Open, In Progress, Waiting for Employee, Resolved, Closed)
 */
export const updateTicketStatus = asyncHandler(async (req, res, next) => {
  const { status, resolutionNotes } = req.body;
  const ticket = await HelpdeskTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ApiError(404, 'Helpdesk ticket not found'));
  }

  // Multi-tenant check
  if (
    req.user?.role !== ROLES.SUPER_ADMIN &&
    ticket.companyId.toString() !== req.companyId?.toString()
  ) {
    return next(new ApiError(403, 'Cannot modify tickets from another organization'));
  }

  const prevStatus = ticket.status;
  ticket.status = status;

  if (status === TICKET_STATUS.RESOLVED || status === TICKET_STATUS.CLOSED) {
    ticket.resolvedAt = new Date();
    ticket.resolvedBy = req.user.id;
    if (resolutionNotes) {
      ticket.resolutionNotes = resolutionNotes;
    }
    if (status === TICKET_STATUS.CLOSED) {
      ticket.closedAt = new Date();
    }
  } else if (status === TICKET_STATUS.IN_PROGRESS && prevStatus === TICKET_STATUS.OPEN) {
    if (!ticket.assignedTo) {
      ticket.assignedTo = req.user.id;
    }
  }

  await ticket.save();

  // Notify Employee
  const isResolved = status === TICKET_STATUS.RESOLVED || status === TICKET_STATUS.CLOSED;
  const notifTitle = isResolved
    ? `Ticket #${ticket.ticketNumber} Resolved`
    : `Ticket #${ticket.ticketNumber} Updated: ${status.replace(/_/g, ' ').toUpperCase()}`;

  const notifMsg = isResolved
    ? `Your HR query has been resolved by ${req.user.firstName || 'HR'}.${resolutionNotes ? ` Resolution: "${resolutionNotes}"` : ''}`
    : `Your ticket status is now "${status.replace(/_/g, ' ')}".`;

  await Notification.create({
    recipient: ticket.employee,
    companyId: ticket.companyId,
    sender: req.user.id,
    title: notifTitle,
    message: notifMsg,
    type: isResolved ? NOTIFICATION_TYPES.TICKET_RESOLVED : NOTIFICATION_TYPES.TICKET_UPDATED,
    relatedModel: 'HelpdeskTicket',
    relatedId: ticket._id,
  }).catch(() => {});

  const updatedTicket = await HelpdeskTicket.findById(ticket._id)
    .populate('employee', 'firstName lastName employeeId email avatar department designation')
    .populate('assignedTo', 'firstName lastName email avatar role')
    .populate('resolvedBy', 'firstName lastName email')
    .populate('responses.sender', 'firstName lastName email avatar role designation');

  res.status(200).json(ApiResponse.success(updatedTicket, `Ticket status updated to ${status}`));
});

/**
 * PATCH /api/v1/helpdesk/tickets/:id/assign
 * Assign ticket to a specific HR user
 */
export const assignTicket = asyncHandler(async (req, res, next) => {
  const { assignedTo } = req.body;
  const ticket = await HelpdeskTicket.findById(req.params.id);

  if (!ticket) {
    return next(new ApiError(404, 'Helpdesk ticket not found'));
  }

  if (
    req.user?.role !== ROLES.SUPER_ADMIN &&
    ticket.companyId.toString() !== req.companyId?.toString()
  ) {
    return next(new ApiError(403, 'Cannot assign tickets from another organization'));
  }

  const assignee = await User.findById(assignedTo);
  if (!assignee) {
    return next(new ApiError(404, 'Assignee user not found'));
  }

  ticket.assignedTo = assignee._id;
  if (ticket.status === TICKET_STATUS.OPEN) {
    ticket.status = TICKET_STATUS.IN_PROGRESS;
  }

  await ticket.save();

  // Notify Assignee
  await Notification.create({
    recipient: assignee._id,
    companyId: ticket.companyId,
    sender: req.user.id,
    title: `Ticket Assigned: #${ticket.ticketNumber}`,
    message: `${req.user.firstName || 'Admin'} assigned query "${ticket.subject}" to you.`,
    type: NOTIFICATION_TYPES.TICKET_UPDATED,
    relatedModel: 'HelpdeskTicket',
    relatedId: ticket._id,
  }).catch(() => {});

  const updatedTicket = await HelpdeskTicket.findById(ticket._id)
    .populate('employee', 'firstName lastName employeeId email avatar department designation')
    .populate('assignedTo', 'firstName lastName email avatar role')
    .populate('resolvedBy', 'firstName lastName email');

  res.status(200).json(ApiResponse.success(updatedTicket, `Ticket assigned to ${assignee.firstName} ${assignee.lastName}`));
});

/**
 * GET /api/v1/helpdesk/stats
 * Dashboard overview metrics for HR & Admin
 */
export const getHelpdeskStats = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);

  const [total, open, inProgress, waitingForEmployee, resolved, closed, urgent] = await Promise.all([
    HelpdeskTicket.countDocuments({ ...tenantFilter }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: TICKET_STATUS.OPEN }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: TICKET_STATUS.IN_PROGRESS }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: TICKET_STATUS.WAITING_FOR_EMPLOYEE }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: TICKET_STATUS.RESOLVED }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: TICKET_STATUS.CLOSED }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, priority: TICKET_PRIORITY.URGENT, status: { $ne: TICKET_STATUS.CLOSED } }),
  ]);

  // Aggregation by category
  const categoryStats = await HelpdeskTicket.aggregate([
    { $match: tenantFilter },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  // Recent 5 tickets
  const recentTickets = await HelpdeskTicket.find(tenantFilter)
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('employee', 'firstName lastName email avatar employeeId')
    .populate('assignedTo', 'firstName lastName');

  res.status(200).json(
    ApiResponse.success(
      {
        total,
        open,
        inProgress,
        waitingForEmployee,
        resolved,
        closed,
        urgent,
        active: open + inProgress + waitingForEmployee,
        resolutionRate: total > 0 ? Math.round(((resolved + closed) / total) * 100) : 100,
        byCategory: categoryStats,
        recentTickets,
      },
      'Helpdesk statistics retrieved successfully'
    )
  );
});

/**
 * GET /api/v1/helpdesk/hr-agents
 * Retrieves HR & Admin users available for ticket assignment within the organization
 */
export const getHRAgents = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.query.companyId || req.user.companyId?._id || req.user.companyId;

  const query = {
    role: { $in: [ROLES.HR, ROLES.ADMIN] },
    isActive: true,
  };

  if (companyId) {
    query.companyId = companyId;
  }

  const agents = await User.find(query).select('firstName lastName email avatar role designation employeeId');

  res.status(200).json(ApiResponse.success(agents, 'HR agents retrieved successfully'));
});
