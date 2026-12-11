import AttendanceRule from '../models/AttendanceRule.js';
import Company from '../models/Company.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { resolveTenantId } from '../middleware/auth.js';

// GET /api/v1/attendance-rules
export const getAttendanceRule = asyncHandler(async (req, res) => {
  const companyId = resolveTenantId(req);
  let rule = await AttendanceRule.findOne({ companyId });
  if (!rule) {
    rule = await AttendanceRule.create({ companyId });
  }
  res.json(ApiResponse.success(rule));
});

// PUT /api/v1/attendance-rules
export const updateAttendanceRule = asyncHandler(async (req, res) => {
  const companyId = resolveTenantId(req);
  const allowed = [
    'workStartTime', 'workEndTime', 'lateGracePeriodMinutes',
    'halfDayHours', 'fullDayHours', 'weeklyOffs',
    'enableGeofencing', 'geofenceRadius', 'officeLocation',
    'allowSelfCheckIn', 'requireSelfie', 'overtimeThresholdHours',
  ];
  const updates = {};
  allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
  updates.updatedBy = req.user.id;

  const rule = await AttendanceRule.findOneAndUpdate(
    { companyId },
    { $set: updates },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Sync to Company.attendanceConfig as well
  try {
    const company = await Company.findById(companyId);
    if (company) {
      if (!company.attendanceConfig) company.attendanceConfig = {};
      if (rule.enableGeofencing !== undefined) company.attendanceConfig.locationMatching = rule.enableGeofencing;
      if (rule.requireSelfie !== undefined) company.attendanceConfig.liveImage = rule.requireSelfie;
      if (rule.allowSelfCheckIn !== undefined) company.attendanceConfig.simpleCheckInOut = rule.allowSelfCheckIn;
      if (rule.officeLocation?.lat || rule.geofenceRadius) {
        company.attendanceConfig.officeLocation = {
          latitude: rule.officeLocation?.lat || company.attendanceConfig.officeLocation?.latitude || 12.9716,
          longitude: rule.officeLocation?.lng || company.attendanceConfig.officeLocation?.longitude || 77.5946,
          address: rule.officeLocation?.address || company.attendanceConfig.officeLocation?.address || 'Headquarters Office',
          radiusMeters: rule.geofenceRadius || company.attendanceConfig.officeLocation?.radiusMeters || 200,
        };
      }
      await company.save();
    }
  } catch (err) {
    console.error('Failed to sync Company.attendanceConfig:', err);
  }

  res.json(ApiResponse.success(rule, 'Attendance rules updated successfully'));
});
