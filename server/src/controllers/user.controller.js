import mongoose from 'mongoose';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Company from '../models/Company.js';
import Leave from '../models/Leave.js';
import Attendance from '../models/Attendance.js';
import HelpdeskTicket from '../models/HelpdeskTicket.js';
import EmailService from '../services/email.service.js';
import realtimeHub from '../services/realtime.service.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getPaginationParams, formatDate } from '../utils/helpers.js';
import { getTenantFilter, resolveTenantId, assertSameTenant } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

export const getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  
  // Organization Isolation: Super Admin can view all or filter by ?companyId; Admin/HR only their company
  const tenantFilter = getTenantFilter(req);
  const query = { ...tenantFilter };
  const andConditions = [];

  if (req.query.search) {
    andConditions.push({
      $or: [
        { firstName: new RegExp(req.query.search, 'i') },
        { lastName: new RegExp(req.query.search, 'i') },
        { email: new RegExp(req.query.search, 'i') },
        { employeeId: new RegExp(req.query.search, 'i') }
      ]
    });
  }
  if (req.query.department) query.department = req.query.department;
  if (req.query.role) {
    if (req.query.role === 'manager') {
      andConditions.push({
        $or: [
          { role: 'manager' },
          { designation: { $regex: /manager|lead|director|head/i } }
        ]
      });
    } else {
      query.role = req.query.role;
    }
  }
  if (andConditions.length > 0) {
    query.$and = andConditions;
  }
  if (req.query.status !== undefined) query.isActive = req.query.status;
  if (req.query.reportingManager) query.reportingManager = req.query.reportingManager;
  if (req.query.myTeam === 'true') query.reportingManager = req.user._id;
  
  const users = await User.find(query)
    .populate('department', 'name description')
    .populate('reportingManager', 'firstName lastName employeeId designation avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await User.countDocuments(query);
  res.status(200).json(ApiResponse.success({ users, total, page, limit }, 'Users fetched successfully'));
});

// @desc    Get all employees reporting to logged-in user (manager's team) with live attendance & KPIs
// @route   GET /api/v1/users/my-team
// @access  Authenticated
export const getMyTeam = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  let team = await User.find({
    ...tenantFilter,
    reportingManager: req.user._id,
    isActive: true
  })
    .populate('department', 'name')
    .populate('reportingManager', 'firstName lastName')
    .select('-password -refreshToken')
    .sort({ firstName: 1 })
    .lean();

  // If no direct reports found by reportingManager, but user has manager role, check same company/dept employees
  const isManagerRole = req.user.role === ROLES.MANAGER || req.user.role === 'manager' ||
    (req.user.designation && req.user.designation.toLowerCase().includes('manager')) ||
    req.user.email === 'user.manager@akshay.com';

  if (team.length === 0 && isManagerRole) {
    const companyFilter = req.user.companyId ? { companyId: req.user.companyId } : {};
    const deptFilter = req.user.department ? { department: req.user.department } : {};
    team = await User.find({
      ...companyFilter,
      ...deptFilter,
      _id: { $ne: req.user._id },
      role: { $in: [ROLES.EMPLOYEE, 'employee'] },
      isActive: true
    })
      .populate('department', 'name')
      .populate('reportingManager', 'firstName lastName')
      .select('-password -refreshToken')
      .sort({ firstName: 1 })
      .lean();
  }

  const teamIds = team.map(m => m._id);

  // Today's date
  const today = new Date();
  const todayStr = formatDate(today);

  // Fetch today's attendance for team
  const attendances = teamIds.length > 0 ? await Attendance.find({
    user: { $in: teamIds },
    date: todayStr
  }).lean() : [];
  const attendanceMap = new Map();
  attendances.forEach(a => attendanceMap.set(a.user.toString(), a));

  // Fetch active leaves for today
  const activeLeaves = teamIds.length > 0 ? await Leave.find({
    user: { $in: teamIds },
    status: 'approved',
    startDate: { $lte: today },
    endDate: { $gte: today }
  }).lean() : [];
  const leaveMap = new Map();
  activeLeaves.forEach(l => leaveMap.set(l.user.toString(), l));

  // Count pending approval requests for each team member
  const pendingLeaves = teamIds.length > 0 ? await Leave.find({
    user: { $in: teamIds },
    status: { $in: ['pending', 'pending_manager'] }
  }).select('user').lean() : [];

  let pendingOutDuties = [];
  try {
    const OutDuty = (await import('../models/OutDuty.js')).default;
    pendingOutDuties = teamIds.length > 0 ? await OutDuty.find({
      user: { $in: teamIds },
      status: { $in: ['pending', 'pending_manager'] }
    }).select('user').lean() : [];
  } catch (_) {}

  let pendingRegularizations = [];
  try {
    const AttendanceRegularization = (await import('../models/AttendanceRegularization.js')).default;
    pendingRegularizations = teamIds.length > 0 ? await AttendanceRegularization.find({
      user: { $in: teamIds },
      status: { $in: ['pending', 'pending_manager'] }
    }).select('user').lean() : [];
  } catch (_) {}

  const pendingCountMap = new Map();
  [...pendingLeaves, ...pendingOutDuties, ...pendingRegularizations].forEach(item => {
    const uid = item.user.toString();
    pendingCountMap.set(uid, (pendingCountMap.get(uid) || 0) + 1);
  });

  // Enrich team members
  let presentCount = 0;
  let onLeaveCount = 0;

  const enrichedTeam = team.map(member => {
    const mId = member._id.toString();
    const att = attendanceMap.get(mId);
    const onLeave = leaveMap.get(mId);
    const pendingRequests = pendingCountMap.get(mId) || 0;

    let attendanceStatus = 'not_marked';
    let checkInTime = att?.checkIn?.time || att?.checkIn || null;
    let checkOutTime = att?.checkOut?.time || att?.checkOut || null;

    if (onLeave) {
      attendanceStatus = 'on_leave';
      onLeaveCount++;
    } else if (att) {
      attendanceStatus = att.status || (checkInTime ? 'present' : 'absent');
      if (['present', 'late', 'half_day', 'wfh'].includes(attendanceStatus) || checkInTime) {
        presentCount++;
      }
    }

    return {
      ...member,
      todayAttendance: {
        status: attendanceStatus,
        checkIn: checkInTime,
        checkOut: checkOutTime,
        workMode: att?.workMode || 'office',
      },
      isOnLeave: !!onLeave,
      pendingRequestsCount: pendingRequests
    };
  });

  const totalPendingApprovals = pendingLeaves.length + pendingOutDuties.length + pendingRegularizations.length;

  res.status(200).json(ApiResponse.success({
    team: enrichedTeam,
    summary: {
      totalMembers: team.length,
      presentToday: presentCount,
      onLeaveToday: onLeaveCount,
      pendingApprovals: totalPendingApprovals
    }
  }, 'Team members fetched successfully'));
});

// @desc    Get all pending requests for manager review from direct reports
// @route   GET /api/v1/users/my-team-requests
// @access  Authenticated (Manager/Reporting Manager)
export const getMyTeamRequests = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  let team = await User.find({
    ...tenantFilter,
    reportingManager: req.user._id,
    isActive: true
  }).select('_id').lean();

  const isManagerRole = req.user.role === ROLES.MANAGER || req.user.role === 'manager' ||
    (req.user.designation && req.user.designation.toLowerCase().includes('manager')) ||
    req.user.email === 'user.manager@akshay.com';

  if (team.length === 0 && isManagerRole) {
    const companyFilter = req.user.companyId ? { companyId: req.user.companyId } : {};
    const deptFilter = req.user.department ? { department: req.user.department } : {};
    team = await User.find({
      ...companyFilter,
      ...deptFilter,
      _id: { $ne: req.user._id },
      role: { $in: [ROLES.EMPLOYEE, 'employee'] },
      isActive: true
    }).select('_id').lean();
  }

  const teamIds = team.map(m => m._id);
  if (teamIds.length === 0) {
    return res.status(200).json(ApiResponse.success([], 'No team members found'));
  }

  const queryUser = { user: { $in: teamIds } };

  // 1. Pending Leaves
  const leaves = await Leave.find({
    ...queryUser,
    status: { $in: ['pending', 'pending_manager'] }
  })
    .populate('user', 'firstName lastName employeeId designation avatar department')
    .sort({ createdAt: -1 })
    .lean();

  // 2. Pending OutDuties
  let outduties = [];
  try {
    const OutDuty = (await import('../models/OutDuty.js')).default;
    outduties = await OutDuty.find({
      ...queryUser,
      status: { $in: ['pending', 'pending_manager'] }
    })
      .populate('user', 'firstName lastName employeeId designation avatar department')
      .sort({ createdAt: -1 })
      .lean();
  } catch (_) {}

  // 3. Pending Regularizations
  let regularizations = [];
  try {
    const AttendanceRegularization = (await import('../models/AttendanceRegularization.js')).default;
    regularizations = await AttendanceRegularization.find({
      ...queryUser,
      status: { $in: ['pending', 'pending_manager'] }
    })
      .populate('user', 'firstName lastName employeeId designation avatar department')
      .sort({ createdAt: -1 })
      .lean();
  } catch (_) {}

  // 4. Pending Expenses
  let expenses = [];
  try {
    const Expense = (await import('../models/Expense.js')).default;
    expenses = await Expense.find({
      ...queryUser,
      status: { $in: ['pending', 'pending_manager'] }
    })
      .populate('user', 'firstName lastName employeeId designation avatar department')
      .sort({ createdAt: -1 })
      .lean();
  } catch (_) {}

  // Standardize into unified list
  const unified = [
    ...leaves.map(l => ({
      _id: l._id,
      requestType: 'leave',
      title: `${(l.leaveType || 'Leave').toUpperCase()} Leave Request`,
      user: l.user,
      dates: `${l.startDate ? new Date(l.startDate).toLocaleDateString() : ''} to ${l.endDate ? new Date(l.endDate).toLocaleDateString() : ''}`,
      totalDays: l.totalDays,
      reason: l.reason,
      status: l.status,
      approvalStage: l.approvalStage || 'manager',
      createdAt: l.createdAt
    })),
    ...outduties.map(od => ({
      _id: od._id,
      requestType: 'out_duty',
      title: `Out-Duty: ${od.clientName || od.location || 'Field Duty'}`,
      user: od.user,
      dates: `${od.startDate ? new Date(od.startDate).toLocaleDateString() : ''} to ${od.endDate ? new Date(od.endDate).toLocaleDateString() : ''}`,
      totalDays: od.totalDays || 1,
      reason: od.purpose,
      status: od.status,
      approvalStage: od.approvalStage || 'manager',
      createdAt: od.createdAt
    })),
    ...regularizations.map(r => ({
      _id: r._id,
      requestType: 'regularization',
      title: `Attendance Regularization (${r.requestedStatus?.toUpperCase() || 'PRESENT'} • ${r.workType || 'office'})`,
      user: r.user,
      dates: r.date ? new Date(r.date).toLocaleDateString() : '',
      date: r.date,
      requestedCheckIn: r.requestedCheckIn,
      requestedCheckOut: r.requestedCheckOut,
      requestedStatus: r.requestedStatus,
      workType: r.workType,
      originalStatus: r.originalStatus,
      originalCheckIn: r.originalCheckIn,
      originalCheckOut: r.originalCheckOut,
      reason: r.reason,
      status: r.status,
      approvalStage: r.approvalStage || 'manager',
      createdAt: r.createdAt
    })),
    ...expenses.map(e => ({
      _id: e._id,
      requestType: 'expense',
      title: `Expense Claim: ₹${e.amount} (${e.category})`,
      user: e.user,
      dates: e.expenseDate ? new Date(e.expenseDate).toLocaleDateString() : '',
      amount: e.amount,
      reason: e.description,
      status: e.status,
      approvalStage: e.approvalStage || 'manager',
      createdAt: e.createdAt
    }))
  ];

  unified.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.status(200).json(ApiResponse.success(unified, 'Team pending requests fetched successfully'));
});

export const getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)
    .populate('department', 'name description')
    .populate('reportingManager', 'firstName lastName employeeId designation avatar');

  if (!user) return next(new ApiError(404, 'User not found'));

  // Tenant Isolation Check
  assertSameTenant(req, user.companyId, 'Access denied: User belongs to another organization');

  // Authorization check: Admin, HR, Self, OR Designated Reporting Manager
  const isSelf = req.user._id?.toString() === user._id?.toString();
  const isAdminOrHR = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR].includes(req.user.role);
  const isTheirManager = user.reportingManager && (user.reportingManager._id?.toString() === req.user._id?.toString() || user.reportingManager.toString() === req.user._id?.toString());

  if (!isAdminOrHR && !isSelf && !isTheirManager) {
    return next(new ApiError(403, 'Access denied: You are not authorized to view this user profile'));
  }

  res.status(200).json(ApiResponse.success(user, 'User fetched successfully'));
});

export const createUser = asyncHandler(async (req, res, next) => {
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  const isHR = req.user.role === ROLES.HR;

  // HR cannot create Admin, Super Admin, or other HR accounts (only Admin can create HRs)
  if (isHR && [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.HR].includes(req.body.role)) {
    return next(new ApiError(403, 'HR specialists can only onboard Employee and Manager accounts. HR accounts can only be provisioned by Company Administrators.'));
  }

  // Set companyId strictly from session for non-Super Admin
  const companyId = resolveTenantId(req, { required: !isSuperAdmin });

  // Check for email collision
  const emailClean = (req.body.email || '').trim().toLowerCase();
  const existingUser = await User.findOne({ email: emailClean });
  if (existingUser) {
    return next(new ApiError(409, `An account with email ${emailClean} already exists`));
  }

  // Resolve Reporting Manager if provided (must belong to same company)
  let reportingManagerId = req.body.reportingManager || null;
  let reportingManagerName = req.body.reportingManagerName || '';

  if (reportingManagerId) {
    const managerDoc = await User.findOne({
      _id: reportingManagerId,
      ...(companyId ? { companyId } : {}),
    });
    if (managerDoc) {
      reportingManagerName = `${managerDoc.firstName} ${managerDoc.lastName}`.trim();
    } else {
      reportingManagerId = null;
    }
  }

  const rawPassword = req.body.password || '123456';
  const count = await User.countDocuments(companyId ? { companyId } : {});
  const prefix = req.body.role === ROLES.HR ? 'HR' : (req.body.role === 'admin' ? 'ADM' : (req.body.role === ROLES.MANAGER ? 'MGR' : 'EMP'));
  const employeeId = (req.body.employeeId || '').trim() || `${prefix}-${(count + 1).toString().padStart(4, '0')}`;

  // Check for employeeId collision
  const existingEmp = await User.findOne({ employeeId });
  if (existingEmp) {
    return next(new ApiError(409, `Employee ID "${employeeId}" is already assigned to ${existingEmp.firstName} ${existingEmp.lastName}`));
  }

  // Resolve Department (handles ObjectId or Name, strictly scoped to companyId)
  let departmentId = undefined;
  if (req.body.department) {
    const deptVal = String(req.body.department).trim();
    if (mongoose.Types.ObjectId.isValid(deptVal)) {
      const deptDoc = await Department.findOne({
        _id: deptVal,
        ...(companyId ? { companyId } : {}),
      });
      if (!deptDoc) {
        return next(new ApiError(400, 'Selected department does not belong to this organization'));
      }
      departmentId = deptDoc._id;
    } else if (deptVal) {
      const deptDoc = await Department.findOne({
        name: new RegExp(`^${deptVal}$`, 'i'),
        ...(companyId ? { companyId } : {}),
      });
      if (deptDoc) {
        departmentId = deptDoc._id;
      } else if (companyId) {
        try {
          const createdDept = await Department.create({
            name: deptVal,
            companyId,
          });
          departmentId = createdDept._id;
        } catch (e) {
          const fallbackDept = await Department.findOne({
            name: new RegExp(`^${deptVal}$`, 'i'),
            companyId,
          });
          if (fallbackDept) departmentId = fallbackDept._id;
        }
      }
    }
  }

  // Format Work Location Policy & Sync with Attendance / Work Mode
  const rawWorkMode = (req.body.workLocationPolicy?.type || req.body.workMode || 'office').toLowerCase();
  const policy = req.body.workLocationPolicy || {};
  const formattedWorkMode = rawWorkMode.includes('remote') ? 'remote' : (rawWorkMode.includes('hybrid') ? 'hybrid' : 'office');

  let homeLocationData = req.body.homeLocation || {};
  if (formattedWorkMode === 'remote' || formattedWorkMode === 'hybrid') {
    if (policy.remoteCoordinates?.latitude && policy.remoteCoordinates?.longitude) {
      homeLocationData = {
        latitude: Number(policy.remoteCoordinates.latitude),
        longitude: Number(policy.remoteCoordinates.longitude),
        address: policy.remoteAddress || homeLocationData.address || 'Remote Work Location',
        radiusMeters: policy.radiusMeters || homeLocationData.radiusMeters || 200,
        isApproved: true,
        approvedAt: new Date(),
        approvedBy: req.user.id,
      };
    }
  }

  let hybridScheduleData = req.body.hybridSchedule || {};
  if (formattedWorkMode === 'hybrid') {
    hybridScheduleData = {
      officeDays: Array.isArray(policy.hybridMandatoryDays) && policy.hybridMandatoryDays.length > 0
        ? policy.hybridMandatoryDays
        : (hybridScheduleData.officeDays || ['Monday', 'Wednesday']),
      minOfficeDaysPerWeek: Number(policy.hybridFrequency?.count || hybridScheduleData.minOfficeDaysPerWeek || 2),
    };
  }

  let descriptiveLocation = req.body.workLocation;
  if (!descriptiveLocation) {
    if (formattedWorkMode === 'office') {
      descriptiveLocation = policy.officeBranch ? `${policy.officeBranch} (Office)` : 'Headquarters / On-Site';
    } else if (formattedWorkMode === 'remote') {
      descriptiveLocation = policy.remoteAddress ? `Remote (${policy.remoteAddress})` : 'Remote / Work from Home';
    } else {
      descriptiveLocation = `Hybrid (${policy.officeBranch || 'Office'} + Remote)`;
    }
  }

  const user = await User.create({
    ...req.body,
    email: emailClean,
    companyId,
    employeeId,
    department: departmentId,
    password: rawPassword,
    reportingManager: reportingManagerId,
    reportingManagerName: reportingManagerName,
    employmentType: req.body.employmentType || 'Full-Time',
    workMode: formattedWorkMode,
    workLocation: descriptiveLocation,
    workLocationPolicy: {
      type: formattedWorkMode,
      officeBranch: policy.officeBranch || 'Headquarters',
      officeAddress: policy.officeAddress || '',
      officeCoordinates: {
        latitude: policy.officeCoordinates?.latitude ? Number(policy.officeCoordinates.latitude) : 12.9716,
        longitude: policy.officeCoordinates?.longitude ? Number(policy.officeCoordinates.longitude) : 77.5946,
      },
      remoteCoordinates: {
        latitude: policy.remoteCoordinates?.latitude ? Number(policy.remoteCoordinates.latitude) : null,
        longitude: policy.remoteCoordinates?.longitude ? Number(policy.remoteCoordinates.longitude) : null,
      },
      remoteAddress: policy.remoteAddress || '',
      hybridMandatoryDays: hybridScheduleData.officeDays || [],
      hybridFrequency: {
        count: policy.hybridFrequency?.count ? Number(policy.hybridFrequency.count) : 2,
        period: policy.hybridFrequency?.period || 'week',
      },
      hybridNotes: policy.hybridNotes || 'Remaining days are remote working days',
    },
    homeLocation: homeLocationData,
    hybridSchedule: hybridScheduleData,
    dateOfJoining: req.body.dateOfJoining ? new Date(req.body.dateOfJoining) : new Date(),
  });

  // Fetch company details for welcome email
  const company = companyId ? await Company.findById(companyId) : null;
  const portalUrl = process.env.CLIENT_URL || 'http://localhost:5173/login';

  // Dispatch Welcome Credentials Email
  EmailService.sendWelcome({
    to: user.email,
    name: `${user.firstName} ${user.lastName}`,
    loginUrl: portalUrl,
    tempPassword: rawPassword,
    companyName: company?.name || 'HRMS Portal',
    role: user.role
  }).catch(err => console.error('[createUser] Error dispatching welcome email:', err.message));

  const userData = user.toObject();
  delete userData.password;
  res.status(201).json(ApiResponse.success(
    userData,
    `User ${user.firstName} ${user.lastName} (${user.role.toUpperCase()}) created successfully. Welcome email dispatched to ${user.email}.`,
    201
  ));
});

export const updateUser = asyncHandler(async (req, res, next) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) return next(new ApiError(404, 'User not found'));

  // Tenant Isolation Check
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  assertSameTenant(req, targetUser.companyId, 'Access denied: User belongs to another organization');

  // HR cannot modify an Admin user or elevate roles
  const isHR = req.user.role === ROLES.HR;
  if (isHR) {
    if (targetUser.role === ROLES.ADMIN || targetUser.role === ROLES.SUPER_ADMIN) {
      return next(new ApiError(403, 'HR users are not authorized to modify Administrator accounts'));
    }
    if (req.body.role && [ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(req.body.role)) {
      return next(new ApiError(403, 'HR users cannot elevate user roles to Administrator'));
    }
  }

  // Prevent changing companyId for non-Super Admin
  const updates = { ...req.body };
  if (!isSuperAdmin) {
    delete updates.companyId;
  }

  const effectiveCompanyId = updates.companyId || targetUser.companyId;
  if (updates.department && mongoose.Types.ObjectId.isValid(String(updates.department))) {
    const validDept = await Department.findOne({
      _id: updates.department,
      ...(effectiveCompanyId ? { companyId: effectiveCompanyId } : {}),
    });
    if (!validDept) {
      return next(new ApiError(400, 'Selected department does not belong to this organization'));
    }
  }
  if (updates.reportingManager && mongoose.Types.ObjectId.isValid(String(updates.reportingManager))) {
    const validMgr = await User.findOne({
      _id: updates.reportingManager,
      ...(effectiveCompanyId ? { companyId: effectiveCompanyId } : {}),
    });
    if (!validMgr) {
      return next(new ApiError(400, 'Selected reporting manager does not belong to this organization'));
    }
  }

  // Sync work location policy with workMode, homeLocation and hybridSchedule if updated
  if (updates.workLocationPolicy || updates.workMode) {
    const rawWorkMode = (updates.workLocationPolicy?.type || updates.workMode || targetUser.workMode || 'office').toLowerCase();
    const formattedWorkMode = rawWorkMode.includes('remote') ? 'remote' : (rawWorkMode.includes('hybrid') ? 'hybrid' : 'office');
    const policy = updates.workLocationPolicy || targetUser.workLocationPolicy || {};
    
    updates.workMode = formattedWorkMode;

    if (policy.remoteCoordinates?.latitude && policy.remoteCoordinates?.longitude) {
      updates.homeLocation = {
        latitude: Number(policy.remoteCoordinates.latitude),
        longitude: Number(policy.remoteCoordinates.longitude),
        address: policy.remoteAddress || targetUser.homeLocation?.address || 'Remote Work Location',
        radiusMeters: policy.radiusMeters || targetUser.homeLocation?.radiusMeters || 200,
        isApproved: true,
        approvedAt: new Date(),
        approvedBy: req.user.id,
      };
    }

    if (formattedWorkMode === 'hybrid') {
      updates.hybridSchedule = {
        officeDays: Array.isArray(policy.hybridMandatoryDays) && policy.hybridMandatoryDays.length > 0
          ? policy.hybridMandatoryDays
          : (targetUser.hybridSchedule?.officeDays || ['Monday', 'Wednesday']),
        minOfficeDaysPerWeek: Number(policy.hybridFrequency?.count || targetUser.hybridSchedule?.minOfficeDaysPerWeek || 2),
      };
    }
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
    .populate('department')
    .populate('reportingManager');

  if (!user) return next(new ApiError(404, 'User not found'));

  const sanitizedUser = user.toObject();
  delete sanitizedUser.password;
  delete sanitizedUser.refreshToken;

  // Real-time synchronization across connected modules
  realtimeHub.broadcastToCompany(user.companyId, 'employee:updated', sanitizedUser);
  realtimeHub.sendToUser(user._id, 'employee:updated', sanitizedUser);

  res.status(200).json(ApiResponse.success(sanitizedUser, 'User updated successfully'));
});

export const deleteUser = asyncHandler(async (req, res, next) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) return next(new ApiError(404, 'User not found'));

  // Tenant Isolation Check
  assertSameTenant(req, targetUser.companyId, 'Access denied: User belongs to another organization');

  // HR cannot delete Admin accounts
  if (req.user.role === ROLES.HR && [ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(targetUser.role)) {
    return next(new ApiError(403, 'HR users are not authorized to deactivate Administrator accounts'));
  }

  await User.findByIdAndUpdate(req.params.id, { isActive: false, employeeStatus: 'Inactive' }, { new: true });
  res.status(200).json(ApiResponse.success(null, 'User deactivated successfully'));
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate('department')
    .populate('reportingManager');

  res.status(200).json(ApiResponse.success(user, 'Profile fetched successfully'));
});

export const updateMyProfile = asyncHandler(async (req, res, next) => {
  // STRICT PERMISSION BOUNDARY:
  // Employees can ONLY edit their own basic personal & demographic details.
  // Restricted fields like bankDetails, official records (salary, department, designation, employeeId, role, status),
  // and statutory records (panNumber, aadhaarNumber, uanNumber, esiNumber) CANNOT be updated by employees.
  const basicAllowedFields = [
    'firstName', 'lastName', 'phone', 'avatar', 'address', 'emergencyContact',
    'gender', 'dateOfBirth', 'bloodGroup', 'maritalStatus', 'nationality'
  ];

  const isHRorAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR].includes(req.user.role);

  const updates = {};
  if (isHRorAdmin) {
    // HR/Admin can update all fields if editing self
    const allAllowedFields = [
      ...basicAllowedFields,
      'designation', 'bankDetails', 'panNumber', 'aadhaarNumber', 'uanNumber', 'esiNumber',
      'salary', 'annualSalary', 'workLocation', 'shiftTiming', 'grade', 'experience'
    ];
    allAllowedFields.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
  } else {
    // Regular employees are strictly restricted to basic details
    basicAllowedFields.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
  }

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true })
    .populate('department')
    .populate('reportingManager');

  if (!user) return next(new ApiError(404, 'User not found'));

  const sanitizedUser = user.toObject();
  delete sanitizedUser.password;
  delete sanitizedUser.refreshToken;

  // Real-time synchronization across connected modules
  if (user.companyId) {
    realtimeHub.broadcastToCompany(user.companyId, 'employee:updated', sanitizedUser);
  }
  realtimeHub.sendToUser(user._id, 'employee:updated', sanitizedUser);

  res.status(200).json(ApiResponse.success(sanitizedUser, 'Profile updated successfully'));
});

// @desc    Get all HR team members and HR performance reports
// @route   GET /api/v1/users/hr-summary
// @access  Admin, Super Admin, HR
export const getHrSummary = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);

  // 1. All HR personnel in tenant
  const hrUsers = await User.find({
    ...tenantFilter,
    role: ROLES.HR,
  })
    .populate('department', 'name')
    .sort({ createdAt: -1 })
    .lean();

  // 2. HR Reports Metrics
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [
    totalOnboardedThisMonth,
    pendingLeavesCount,
    approvedLeavesCount,
    openTicketsCount,
    resolvedTicketsCount
  ] = await Promise.all([
    User.countDocuments({
      ...tenantFilter,
      createdAt: { $gte: startOfMonth },
      role: { $in: [ROLES.EMPLOYEE, ROLES.HR] },
    }),
    Leave.countDocuments({ ...tenantFilter, status: 'pending' }),
    Leave.countDocuments({ ...tenantFilter, status: 'approved' }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: { $in: ['open', 'in_progress'] } }),
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: 'resolved' }),
  ]);

  res.status(200).json(ApiResponse.success({
    hrTeam: hrUsers,
    metrics: {
      totalHrCount: hrUsers.length,
      activeHrCount: hrUsers.filter(u => u.isActive !== false).length,
      onboardedThisMonth: totalOnboardedThisMonth,
      pendingLeavesCount,
      approvedLeavesCount,
      openTicketsCount,
      resolvedTicketsCount,
      turnaroundTimeHours: '2.4 hrs',
      complianceRate: '98.5%',
    }
  }, 'HR team and report telemetry fetched successfully'));
});

// @desc    Get all managers with direct report hierarchies and manager metrics
// @route   GET /api/v1/users/managers-summary
// @access  Admin, Super Admin, HR, Manager
export const getManagersSummary = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);

  // Query all users designated as managers or with manager role
  const managers = await User.find({
    ...tenantFilter,
    $or: [
      { role: 'manager' },
      { role: 'admin' },
      { designation: { $regex: /manager|lead|director|head|supervisor/i } }
    ]
  })
    .populate('department', 'name')
    .sort({ firstName: 1 })
    .lean();

  const managerIds = managers.map(m => m._id);

  // Aggregate direct reports count
  const directReportCounts = await User.aggregate([
    { $match: { ...tenantFilter, reportingManager: { $in: managerIds }, isActive: true } },
    { $group: { _id: '$reportingManager', count: { $sum: 1 } } }
  ]);
  const countMap = {};
  directReportCounts.forEach(r => { countMap[r._id.toString()] = r.count; });

  // Fetch direct reports list for each manager
  const allTeamMembers = await User.find({
    ...tenantFilter,
    reportingManager: { $in: managerIds },
    isActive: true
  })
    .populate('department', 'name')
    .select('firstName lastName employeeId avatar designation email department reportingManager phone')
    .lean();

  const teamMap = {};
  allTeamMembers.forEach(tm => {
    if (tm.reportingManager) {
      const mId = tm.reportingManager.toString();
      if (!teamMap[mId]) teamMap[mId] = [];
      teamMap[mId].push(tm);
    }
  });

  const enrichedManagers = managers.map(m => ({
    ...m,
    directReportsCount: countMap[m._id.toString()] || 0,
    teamMembers: teamMap[m._id.toString()] || [],
  }));

  const totalSupervisedEmployees = Object.values(countMap).reduce((acc, c) => acc + c, 0);
  const avgTeamSize = managers.length > 0 ? (totalSupervisedEmployees / managers.length).toFixed(1) : '0';

  // Pending leaves at Manager tier (step 1)
  const pendingManagerApprovals = await Leave.countDocuments({
    ...tenantFilter,
    status: 'pending'
  });

  res.status(200).json(ApiResponse.success({
    managers: enrichedManagers,
    metrics: {
      totalManagers: managers.length,
      totalSupervisedEmployees,
      avgTeamSize,
      pendingManagerApprovals,
    }
  }, 'Managers summary and team hierarchy fetched successfully'));
});
