import Attendance from '../models/Attendance.js';
import AttendanceRule from '../models/AttendanceRule.js';
import Company from '../models/Company.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import mongoose from 'mongoose';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ATTENDANCE_STATUS, WORK_MODES, ROLES } from '../config/constants.js';
import { getPaginationParams, formatDate } from '../utils/helpers.js';
import { getTenantFilter, resolveTenantId, assertSameTenant, extractCompanyId } from '../middleware/auth.js';

/**
 * Calculates geodesic distance between two GPS coordinates in meters (Haversine formula)
 */
function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371e3; // metres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

/**
 * Normalizes work mode into standard: 'office' | 'wfh' | 'hybrid'
 */
function normalizeWorkMode(raw) {
  if (!raw) return 'office';
  const str = String(raw).toLowerCase();
  if (str.includes('hybrid')) return 'hybrid';
  if (str.includes('wfh') || str.includes('home') || str.includes('remote')) return 'wfh';
  return 'office';
}

/**
 * Helper to fetch company's active attendance configuration
 */
export const getCompanyAttendanceConfig = async (companyId) => {
  const defaultConfig = {
    simpleCheckInOut: true,
    liveImage: false,
    location: false,
    locationMatching: false,
    wfhRequiresHomeLocation: true,
    workStartTime: '09:30',
    workEndTime: '18:30',
    lateGracePeriodMinutes: 15,
    halfDayHours: 4.5,
    fullDayHours: 9,
    weeklyOffs: ['Saturday', 'Sunday'],
    officeLocation: {
      latitude: 12.9716,
      longitude: 77.5946,
      address: 'Headquarters Office, Bangalore',
      radiusMeters: 200,
    },
  };

  let company = null;
  if (companyId) {
    company = await Company.findById(companyId);
  }
  const effectiveCompanyId = company?._id || companyId;
  const rule = effectiveCompanyId ? await AttendanceRule.findOne({ companyId: effectiveCompanyId }) : null;

  if (!company || !company.attendanceConfig) {
    if (rule) {
      return {
        ...defaultConfig,
        simpleCheckInOut: rule.allowSelfCheckIn ?? true,
        liveImage: rule.requireSelfie ?? false,
        location: rule.enableGeofencing ?? false,
        locationMatching: rule.enableGeofencing ?? false,
        workStartTime: rule.workStartTime || '09:30',
        workEndTime: rule.workEndTime || '18:30',
        lateGracePeriodMinutes: rule.lateGracePeriodMinutes ?? 15,
        halfDayHours: rule.halfDayHours ?? 4.5,
        fullDayHours: rule.fullDayHours ?? 9,
        weeklyOffs: rule.weeklyOffs || ['Saturday', 'Sunday'],
        officeLocation: {
          latitude: rule.officeLocation?.lat || 12.9716,
          longitude: rule.officeLocation?.lng || 77.5946,
          address: rule.officeLocation?.address || 'Headquarters Office, Bangalore',
          radiusMeters: rule.geofenceRadius || 200,
        },
      };
    }
    return defaultConfig;
  }

  return {
    simpleCheckInOut: company.attendanceConfig.simpleCheckInOut ?? rule?.allowSelfCheckIn ?? true,
    liveImage: company.attendanceConfig.liveImage ?? rule?.requireSelfie ?? false,
    location: company.attendanceConfig.location ?? rule?.enableGeofencing ?? false,
    locationMatching: company.attendanceConfig.locationMatching ?? rule?.enableGeofencing ?? false,
    wfhRequiresHomeLocation: company.attendanceConfig.wfhRequiresHomeLocation ?? true,
    workStartTime: rule?.workStartTime || '09:30',
    workEndTime: rule?.workEndTime || '18:30',
    lateGracePeriodMinutes: rule?.lateGracePeriodMinutes ?? 15,
    halfDayHours: rule?.halfDayHours ?? 4.5,
    fullDayHours: rule?.fullDayHours ?? 9,
    weeklyOffs: rule?.weeklyOffs || ['Saturday', 'Sunday'],
    officeLocation: {
      latitude: company.attendanceConfig.officeLocation?.latitude || rule?.officeLocation?.lat || 12.9716,
      longitude: company.attendanceConfig.officeLocation?.longitude || rule?.officeLocation?.lng || 77.5946,
      address: company.attendanceConfig.officeLocation?.address || rule?.officeLocation?.address || 'Headquarters Office, Bangalore',
      radiusMeters: company.attendanceConfig.officeLocation?.radiusMeters || rule?.geofenceRadius || 200,
    },
  };
};

/**
 * GET /api/v1/attendance/config
 * Retrieves company's active attendance rules
 */
export const getAttendanceConfig = asyncHandler(async (req, res, next) => {
  const companyId = resolveTenantId(req);
  const config = await getCompanyAttendanceConfig(companyId);
  res.status(200).json(ApiResponse.success(config, 'Attendance configuration retrieved successfully'));
});

/**
 * PUT /api/v1/attendance/config
 * Allows Admin and HR to independently configure attendance rules and set office geofence
 */
export const updateAttendanceConfig = asyncHandler(async (req, res, next) => {
  const companyId = resolveTenantId(req);

  const company = await Company.findById(companyId);
  if (!company) {
    return next(new ApiError(404, 'Company not found.'));
  }

  const { simpleCheckInOut, liveImage, location, locationMatching, wfhRequiresHomeLocation, officeLocation, workStartTime, workEndTime, lateGracePeriodMinutes } = req.body;

  if (!company.attendanceConfig) {
    company.attendanceConfig = {};
  }

  if (simpleCheckInOut !== undefined) company.attendanceConfig.simpleCheckInOut = Boolean(simpleCheckInOut);
  if (liveImage !== undefined) company.attendanceConfig.liveImage = Boolean(liveImage);
  if (location !== undefined) company.attendanceConfig.location = Boolean(location);
  if (locationMatching !== undefined) company.attendanceConfig.locationMatching = Boolean(locationMatching);
  if (wfhRequiresHomeLocation !== undefined) company.attendanceConfig.wfhRequiresHomeLocation = Boolean(wfhRequiresHomeLocation);

  if (officeLocation) {
    company.attendanceConfig.officeLocation = {
      latitude: Number(officeLocation.latitude) || company.attendanceConfig.officeLocation?.latitude || 12.9716,
      longitude: Number(officeLocation.longitude) || company.attendanceConfig.officeLocation?.longitude || 77.5946,
      address: officeLocation.address || company.attendanceConfig.officeLocation?.address || 'Headquarters Office',
      radiusMeters: Number(officeLocation.radiusMeters) || company.attendanceConfig.officeLocation?.radiusMeters || 200,
    };
  }

  await company.save();

  // Also sync to AttendanceRule model
  try {
    const ruleUpdates = {
      enableGeofencing: company.attendanceConfig.locationMatching,
      geofenceRadius: company.attendanceConfig.officeLocation?.radiusMeters || 200,
      requireSelfie: company.attendanceConfig.liveImage,
      allowSelfCheckIn: company.attendanceConfig.simpleCheckInOut,
      officeLocation: {
        lat: company.attendanceConfig.officeLocation?.latitude,
        lng: company.attendanceConfig.officeLocation?.longitude,
        address: company.attendanceConfig.officeLocation?.address,
      },
      updatedBy: req.user.id,
    };
    if (workStartTime) ruleUpdates.workStartTime = workStartTime;
    if (workEndTime) ruleUpdates.workEndTime = workEndTime;
    if (lateGracePeriodMinutes !== undefined) ruleUpdates.lateGracePeriodMinutes = Number(lateGracePeriodMinutes);

    await AttendanceRule.findOneAndUpdate(
      { companyId: company._id },
      { $set: ruleUpdates },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    console.error('Failed to sync AttendanceRule in updateAttendanceConfig:', err);
  }

  const updatedConfig = await getCompanyAttendanceConfig(companyId);

  res.status(200).json(
    ApiResponse.success(
      updatedConfig,
      'Attendance rules and office geofence updated successfully by HR/Admin'
    )
  );
});

/**
 * POST /api/v1/attendance/check-in
 * Intelligent check-in enforcing Office, WFH, and Hybrid schedules
 */
export const checkIn = asyncHandler(async (req, res, next) => {
  const todayDate = formatDate(new Date());
  const user = await User.findById(req.user.id);
  if (!user) return next(new ApiError(404, 'Employee record not found'));

  const companyId = extractCompanyId(req.companyId || req.user.companyId || user.companyId);
  if (!companyId) return next(new ApiError(403, 'Organization context required for check-in'));

  let attendance = await Attendance.findOne({ user: req.user.id, companyId, date: todayDate });
  if (attendance) return next(new ApiError(400, 'Already checked in for today'));

  const config = await getCompanyAttendanceConfig(companyId);

  // 1. Determine Assigned & Effective Work Mode based on Schedule
  const assignedMode = normalizeWorkMode(user.workMode);
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayDayName = dayNames[new Date().getDay()];

  let effectiveMode = 'office';
  let isScheduledOfficeDay = false;
  const scheduledOfficeDays = user.hybridSchedule?.officeDays || ['Monday', 'Wednesday'];

  if (assignedMode === 'hybrid') {
    isScheduledOfficeDay = scheduledOfficeDays.includes(todayDayName);
    effectiveMode = isScheduledOfficeDay ? 'office' : 'wfh';
  } else if (assignedMode === 'wfh') {
    isScheduledOfficeDay = false;
    effectiveMode = 'wfh';
  } else {
    // office
    isScheduledOfficeDay = true;
    effectiveMode = 'office';
  }

  // 2. Rule Check: Live Image / Selfie enforcement
  if (config.liveImage && !req.body.selfieImage) {
    return next(new ApiError(400, 'Live selfie photo is required for attendance by your organization rules.'));
  }

  // 3. Location Capture enforcement
  if (config.location || config.locationMatching) {
    if (
      !req.body.location ||
      typeof req.body.location.latitude !== 'number' ||
      typeof req.body.location.longitude !== 'number'
    ) {
      return next(
        new ApiError(
          400,
          'GPS location coordinates are required for attendance. Please turn on device location services.'
        )
      );
    }
  }

  // 4. Geofence & Proximity Matching
  let distanceMeters = null;
  let isWithinRadius = true;
  let targetType = 'unrestricted';
  let targetAddress = 'Unrestricted Location';
  let targetRadius = 200;

  if (config.locationMatching && req.body.location?.latitude != null) {
    const userLat = req.body.location.latitude;
    const userLng = req.body.location.longitude;

    if (effectiveMode === 'office') {
      // ── OFFICE GEOFENCE ENFORCEMENT ──
      targetType = 'office';
      const office = config.officeLocation || {
        latitude: 12.9716,
        longitude: 77.5946,
        address: 'Headquarters Office, Bangalore',
        radiusMeters: 200,
      };
      targetAddress = office.address || 'Office Premises';
      targetRadius = office.radiusMeters || 200;

      distanceMeters = calculateDistanceMeters(userLat, userLng, office.latitude, office.longitude);
      isWithinRadius = distanceMeters <= targetRadius;

      if (!isWithinRadius) {
        const errorMsg =
          assignedMode === 'hybrid'
            ? `Office Geofence Restricted: Today (${todayDayName}) is your scheduled Office Day. You are ${distanceMeters}m away from the office (${targetAddress}). Office employees must check in on-site (within ${targetRadius}m).`
            : `Office Geofence Restricted: You are ${distanceMeters}m away from the office (${targetAddress}). Office employees must check in within office premises (${targetRadius}m permitted radius).`;
        return next(new ApiError(400, errorMsg));
      }
    } else {
      // ── WFH HOME GEOFENCE ENFORCEMENT ──
      targetType = 'home';
      const home = user.homeLocation;

      // Check if employee has registered home location
      if (!home?.latitude || !home?.longitude) {
        if (config.wfhRequiresHomeLocation) {
          return next(
            new ApiError(
              400,
              'WFH check-in requires a registered home location. Please register your home GPS coordinates in your attendance screen before checking in.'
            )
          );
        }
      } else if (!home.isApproved) {
        if (config.wfhRequiresHomeLocation) {
          return next(
            new ApiError(
              400,
              'Your registered WFH home location is currently pending HR approval. Please contact HR to approve your home location.'
            )
          );
        }
      } else {
        // Registered and Approved home location check
        targetAddress = home.address || 'Approved Home Location';
        targetRadius = home.radiusMeters || 200;

        distanceMeters = calculateDistanceMeters(userLat, userLng, home.latitude, home.longitude);
        isWithinRadius = distanceMeters <= targetRadius;

        if (!isWithinRadius) {
          return next(
            new ApiError(
              400,
              `WFH Location Restricted: You are ${distanceMeters}m away from your approved home location (${targetAddress}). WFH check-in must be within ${targetRadius}m of your registered home.`
            )
          );
        }
      }
    }
  }

  // 5. Calculate Status & Lateness dynamically based on Attendance Rules
  const now = new Date();
  const workStartTime = config.workStartTime || '09:30';
  const [startHour, startMin] = workStartTime.split(':').map(Number);
  const graceMinutes = config.lateGracePeriodMinutes ?? 15;
  const cutoffMinutes = (isNaN(startHour) ? 9 : startHour) * 60 + (isNaN(startMin) ? 30 : startMin) + graceMinutes;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const isLate = currentMinutes > cutoffMinutes;

  let status = ATTENDANCE_STATUS.PRESENT;
  if (effectiveMode === 'wfh') {
    status = ATTENDANCE_STATUS.WFH;
  } else if (isLate) {
    status = ATTENDANCE_STATUS.LATE;
  }

  const locationPayload = req.body.location
    ? {
        ...req.body.location,
        distanceMeters,
        isWithinRadius,
        targetType,
        targetAddress,
        targetRadius,
      }
    : undefined;

  const scheduleContext = {
    assignedMode,
    effectiveMode,
    isScheduledOfficeDay,
    scheduledOfficeDays,
    todayDayName,
  };

  attendance = await Attendance.create({
    user: req.user.id,
    companyId: companyId || req.user.companyId,
    date: todayDate,
    checkIn: now,
    status,
    workMode: effectiveMode === 'wfh' ? WORK_MODES.WFH : WORK_MODES.OFFICE,
    location: locationPayload,
    scheduleContext,
    selfieImage: req.body.selfieImage || null,
    notes: req.body.notes,
  });

  const successMessage =
    effectiveMode === 'wfh'
      ? `Checked in for Work From Home shift at approved home location (${targetAddress})`
      : `Checked in successfully on-site at ${targetAddress} (${isLate ? 'Late arrival recorded' : 'On-time'})`;

  res.status(201).json(ApiResponse.success(attendance, successMessage, 201));
});

export const checkOut = asyncHandler(async (req, res, next) => {
  const todayDate = formatDate(new Date());
  const companyId = extractCompanyId(req.companyId || req.user.companyId);
  const attendance = await Attendance.findOne({
    user: req.user.id,
    ...(companyId ? { companyId } : {}),
    date: todayDate,
  });
  if (!attendance) return next(new ApiError(404, 'No check-in found for today'));
  if (attendance.checkOut) return next(new ApiError(400, 'Already checked out'));

  const config = await getCompanyAttendanceConfig(companyId || attendance.companyId);

  // If live image is enabled and provided on checkout
  if (config.liveImage && req.body.selfieImage) {
    attendance.checkOutSelfieImage = req.body.selfieImage;
  }

  if (req.body.location) {
    let distanceMeters = null;
    let isWithinRadius = true;

    if (config.locationMatching && config.officeLocation) {
      distanceMeters = calculateDistanceMeters(
        req.body.location.latitude,
        req.body.location.longitude,
        config.officeLocation.latitude,
        config.officeLocation.longitude
      );
      isWithinRadius = distanceMeters <= (config.officeLocation.radiusMeters || 200);
    }

    attendance.checkOutLocation = {
      ...req.body.location,
      distanceMeters,
      isWithinRadius,
    };
  }

  attendance.checkOut = new Date();
  const hours = (attendance.checkOut - attendance.checkIn) / (1000 * 60 * 60);
  attendance.workHours = Number(hours.toFixed(2));

  if (attendance.workHours < 4 && attendance.status !== ATTENDANCE_STATUS.WFH) {
    attendance.status = ATTENDANCE_STATUS.HALF_DAY;
  }
  if (req.body.notes) attendance.notes = req.body.notes;
  await attendance.save();
  res.status(200).json(ApiResponse.success(attendance, 'Checked out successfully'));
});

/**
 * GET /api/v1/attendance/today
 * Returns today's check-in/out records PLUS employee's assigned work mode,
 * effective mode for today, schedule info, and home location status.
 */
export const getTodayStatus = asyncHandler(async (req, res) => {
  const todayDate = formatDate(new Date());
  const [attendance, user] = await Promise.all([
    Attendance.findOne({ user: req.user.id, date: todayDate }),
    User.findById(req.user.id).select('workMode homeLocation hybridSchedule firstName lastName designation department'),
  ]);

  const companyId = req.companyId || req.user.companyId?._id || req.user.companyId || user?.companyId;
  const config = await getCompanyAttendanceConfig(companyId);

  const assignedMode = normalizeWorkMode(user?.workMode);
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayDayName = dayNames[new Date().getDay()];

  let effectiveTodayMode = 'office';
  let isScheduledOfficeDay = false;
  const scheduledOfficeDays = user?.hybridSchedule?.officeDays || ['Monday', 'Wednesday'];

  if (assignedMode === 'hybrid') {
    isScheduledOfficeDay = scheduledOfficeDays.includes(todayDayName);
    effectiveTodayMode = isScheduledOfficeDay ? 'office' : 'wfh';
  } else if (assignedMode === 'wfh') {
    isScheduledOfficeDay = false;
    effectiveTodayMode = 'wfh';
  } else {
    isScheduledOfficeDay = true;
    effectiveTodayMode = 'office';
  }

  const responseData = {
    attendance: attendance || null,
    // Work mode & schedule context
    assignedWorkMode: assignedMode,
    effectiveTodayMode,
    isScheduledOfficeDay,
    todayDayName,
    scheduledOfficeDays,
    minOfficeDaysPerWeek: user?.hybridSchedule?.minOfficeDaysPerWeek || 2,
    // Home Location status
    homeLocation: {
      isRegistered: Boolean(user?.homeLocation?.latitude && user?.homeLocation?.longitude),
      isApproved: Boolean(user?.homeLocation?.isApproved),
      latitude: user?.homeLocation?.latitude || null,
      longitude: user?.homeLocation?.longitude || null,
      address: user?.homeLocation?.address || '',
      radiusMeters: user?.homeLocation?.radiusMeters || 200,
      requestedAt: user?.homeLocation?.requestedAt || null,
      approvedAt: user?.homeLocation?.approvedAt || null,
    },
    // Company office geofence
    officeLocation: config.officeLocation,
    config,
  };

  res.status(200).json(ApiResponse.success(responseData, 'Today status fetched'));
});

/**
 * POST /api/v1/attendance/home-location
 * Allows WFH / Hybrid employees to register or update their home coordinates for HR approval
 */
export const registerHomeLocation = asyncHandler(async (req, res, next) => {
  const { latitude, longitude, address, notes, radiusMeters } = req.body;

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return next(new ApiError(400, 'Valid Latitude and Longitude coordinates are required'));
  }
  if (!address?.trim()) {
    return next(new ApiError(400, 'Home street address is required'));
  }

  const user = await User.findById(req.user.id);
  if (!user) return next(new ApiError(404, 'User not found'));

  user.homeLocation = {
    latitude,
    longitude,
    address: address.trim(),
    radiusMeters: Number(radiusMeters) || 200,
    isApproved: false,
    requestedAt: new Date(),
    approvedBy: null,
    approvedAt: null,
    notes: notes?.trim() || '',
  };

  await user.save();

  // Notify HR team
  const companyId = req.companyId || user.companyId;
  const hrUsers = await User.find({ companyId, role: { $in: [ROLES.HR, ROLES.ADMIN] } }).select('_id');
  if (hrUsers && hrUsers.length > 0) {
    const notifications = hrUsers.map((hr) => ({
      recipient: hr._id,
      sender: user._id,
      companyId,
      title: 'WFH Home Location Approval Request',
      message: `${user.firstName} ${user.lastName} registered a WFH home location (${address.trim()}) awaiting your approval.`,
      type: 'system_alert',
      priority: 'medium',
    }));
    await Notification.insertMany(notifications).catch(() => {});
  }

  res.status(200).json(
    ApiResponse.success(
      user.homeLocation,
      'Home location submitted successfully. Awaiting HR approval.'
    )
  );
});

/**
 * PUT /api/v1/attendance/home-location/:userId/approve
 * HR / Admin approves or modifies an employee's registered home location
 */
export const approveHomeLocation = asyncHandler(async (req, res, next) => {
  const { isApproved = true, radiusMeters, adminNotes } = req.body;
  const targetUser = await User.findById(req.params.userId);
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId, 'Access denied: Employee belongs to another organization');

  if (!targetUser.homeLocation) {
    targetUser.homeLocation = {};
  }

  targetUser.homeLocation.isApproved = Boolean(isApproved);
  targetUser.homeLocation.approvedBy = req.user.id;
  targetUser.homeLocation.approvedAt = new Date();
  if (radiusMeters) {
    targetUser.homeLocation.radiusMeters = Number(radiusMeters);
  }

  await targetUser.save();

  // Send notification to employee
  await Notification.create({
    recipient: targetUser._id,
    sender: req.user.id,
    companyId: targetUser.companyId,
    title: isApproved ? 'WFH Home Location Approved' : 'WFH Home Location Declined',
    message: isApproved
      ? `Your registered home location (${targetUser.homeLocation.address || 'Home'}) has been verified and approved by HR.`
      : `Your WFH home location registration was reviewed by HR. ${adminNotes || 'Please contact HR.'}`,
    type: 'system_alert',
    priority: isApproved ? 'medium' : 'high',
  }).catch(() => {});

  res.status(200).json(
    ApiResponse.success(
      targetUser.homeLocation,
      `Home location ${isApproved ? 'approved' : 'declined'} successfully`
    )
  );
});

/**
 * PUT /api/v1/attendance/employee-schedule/:userId
 * HR / Admin assigns Work Mode (Office, WFH, Hybrid) & Hybrid schedule to an individual employee
 */
export const updateEmployeeSchedule = asyncHandler(async (req, res, next) => {
  const { workMode, officeDays, minOfficeDaysPerWeek, homeLocation, shiftTiming } = req.body;
  const targetUser = await User.findById(req.params.userId);
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId, 'Access denied: Employee belongs to another organization');

  if (workMode) {
    targetUser.workMode = normalizeWorkMode(workMode);
  }
  if (shiftTiming) {
    targetUser.shiftTiming = shiftTiming;
  }

  if (!targetUser.hybridSchedule) {
    targetUser.hybridSchedule = { officeDays: ['Monday', 'Wednesday'], minOfficeDaysPerWeek: 2 };
  }

  if (Array.isArray(officeDays)) {
    targetUser.hybridSchedule.officeDays = officeDays;
  }
  if (minOfficeDaysPerWeek != null) {
    targetUser.hybridSchedule.minOfficeDaysPerWeek = Number(minOfficeDaysPerWeek);
  }

  if (homeLocation) {
    targetUser.homeLocation = {
      latitude: homeLocation.latitude ?? targetUser.homeLocation?.latitude,
      longitude: homeLocation.longitude ?? targetUser.homeLocation?.longitude,
      address: homeLocation.address ?? targetUser.homeLocation?.address,
      radiusMeters: homeLocation.radiusMeters ?? targetUser.homeLocation?.radiusMeters ?? 200,
      isApproved: homeLocation.isApproved ?? true,
      approvedBy: req.user.id,
      approvedAt: new Date(),
    };
  }

  await targetUser.save();

  // Notify employee
  await Notification.create({
    recipient: targetUser._id,
    sender: req.user.id,
    companyId: targetUser.companyId,
    title: 'Work Mode & Schedule Updated',
    message: `Your work mode has been set to ${targetUser.workMode.toUpperCase()}${
      targetUser.workMode === 'hybrid'
        ? ` with assigned office days on ${targetUser.hybridSchedule.officeDays.join(', ')}.`
        : '.'
    }`,
    type: 'system_alert',
    priority: 'medium',
  }).catch(() => {});

  res.status(200).json(
    ApiResponse.success(
      {
        workMode: targetUser.workMode,
        hybridSchedule: targetUser.hybridSchedule,
        homeLocation: targetUser.homeLocation,
      },
      'Employee work mode and schedule updated successfully'
    )
  );
});

/**
 * GET /api/v1/attendance/work-mode-overview
 * HR / Admin overview of all employees by work mode (Office, WFH, Hybrid) with pending home location approvals
 */
export const getWorkModeOverview = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  const users = await User.find({ ...tenantFilter, isActive: { $ne: false } })
    .select('firstName lastName employeeId designation avatar department workMode homeLocation hybridSchedule')
    .populate('department', 'name')
    .sort({ firstName: 1 });

  let totalOffice = 0;
  let totalWfh = 0;
  let totalHybrid = 0;
  const pendingHomeApprovals = [];

  const employeeList = users.map((u) => {
    const mode = normalizeWorkMode(u.workMode);
    if (mode === 'wfh') totalWfh++;
    else if (mode === 'hybrid') totalHybrid++;
    else totalOffice++;

    if (u.homeLocation?.latitude && !u.homeLocation?.isApproved) {
      pendingHomeApprovals.push({
        _id: u._id,
        firstName: u.firstName,
        lastName: u.lastName,
        employeeId: u.employeeId,
        designation: u.designation,
        workMode: mode,
        homeLocation: u.homeLocation,
      });
    }

    return {
      _id: u._id,
      name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
      employeeId: u.employeeId,
      designation: u.designation,
      department: u.department?.name || u.department || 'General',
      workMode: mode,
      hybridSchedule: u.hybridSchedule || { officeDays: ['Monday', 'Wednesday'], minOfficeDaysPerWeek: 2 },
      homeLocation: u.homeLocation || { isApproved: false },
    };
  });

  res.status(200).json(
    ApiResponse.success({
      summary: {
        totalStaff: users.length,
        totalOffice,
        totalWfh,
        totalHybrid,
        pendingHomeApprovalsCount: pendingHomeApprovals.length,
      },
      pendingHomeApprovals,
      employees: employeeList,
    })
  );
});

export const getMyAttendance = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const query = { user: req.user.id };
  if (req.companyId) query.companyId = req.companyId;
  if (req.query.startDate && req.query.endDate) {
    const start = new Date(req.query.startDate);
    const endRaw = String(req.query.endDate);
    const end = /^\d{4}-\d{2}-\d{2}$/.test(endRaw)
      ? new Date(`${endRaw}T23:59:59.999Z`)
      : new Date(endRaw);
    query.date = { $gte: start, $lte: end };
  }
  if (req.query.status) query.status = req.query.status;
  if (req.query.workMode) query.workMode = req.query.workMode;

  const attendance = await Attendance.find(query).sort({ date: -1 }).skip(skip).limit(limit);
  const total = await Attendance.countDocuments(query);
  res.status(200).json(ApiResponse.success({ attendance, total, page, limit }));
});

export const getAllAttendance = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const tenantFilter = getTenantFilter(req);
  const query = { ...tenantFilter };

  if (req.query.userId) query.user = req.query.userId;
  if (req.query.status) query.status = req.query.status;
  if (req.query.workMode) query.workMode = req.query.workMode;
  if (req.query.startDate && req.query.endDate) {
    const start = new Date(req.query.startDate);
    const endRaw = String(req.query.endDate);
    const end = /^\d{4}-\d{2}-\d{2}$/.test(endRaw)
      ? new Date(`${endRaw}T23:59:59.999Z`)
      : new Date(endRaw);
    query.date = { $gte: start, $lte: end };
  }
  const attendance = await Attendance.find(query)
    .populate('user', 'firstName lastName employeeId designation avatar department')
    .sort({ date: -1 })
    .skip(skip)
    .limit(limit);
  const total = await Attendance.countDocuments(query);
  res.status(200).json(ApiResponse.success({ attendance, total, page, limit }));
});

export const getAttendanceReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, userId } = req.query;
  const tenantFilter = getTenantFilter(req);
  const matchStage = {};

  if (tenantFilter.companyId) {
    matchStage.companyId = new mongoose.Types.ObjectId(tenantFilter.companyId.toString());
  }

  if (startDate && endDate) matchStage.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
  if (userId) matchStage.user = new mongoose.Types.ObjectId(userId);

  const report = await Attendance.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$user',
        totalPresent: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        totalWFH: { $sum: { $cond: [{ $in: ['$status', ['wfh', 'work_from_home']] }, 1, 0] } },
        totalAbsent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        totalLate: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
        totalHalfDay: { $sum: { $cond: [{ $eq: ['$status', 'half_day'] }, 1, 0] } },
        avgWorkHours: { $avg: '$workHours' },
      },
    },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    {
      $project: {
        'user.firstName': 1,
        'user.lastName': 1,
        'user.employeeId': 1,
        totalPresent: 1,
        totalWFH: 1,
        totalAbsent: 1,
        totalLate: 1,
        totalHalfDay: 1,
        avgWorkHours: 1,
      },
    },
  ]);
  res.status(200).json(ApiResponse.success(report, 'Report generated'));
});
