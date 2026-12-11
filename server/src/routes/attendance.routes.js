import express from 'express';
import {
  checkIn,
  checkOut,
  getTodayStatus,
  getMyAttendance,
  getAllAttendance,
  getAttendanceReport,
  getAttendanceConfig,
  updateAttendanceConfig,
  registerHomeLocation,
  approveHomeLocation,
  updateEmployeeSchedule,
  getWorkModeOverview,
} from '../controllers/attendance.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  checkInSchema,
  checkOutSchema,
  querySchema,
  attendanceConfigSchema,
} from '../validators/attendance.validator.js';

const router = express.Router();

router.use(protect, requireTenant);

router.get('/config', getAttendanceConfig);
router.put('/config', authorize('admin', 'hr', 'super_admin'), validate(attendanceConfigSchema), updateAttendanceConfig);

// Employee Check-in / Check-out & Status
router.post('/check-in', validate(checkInSchema), checkIn);
router.post('/check-out', validate(checkOutSchema), checkOut);
router.get('/today', getTodayStatus);
router.get('/me', validate(querySchema, 'query'), getMyAttendance);
router.get('/my', validate(querySchema, 'query'), getMyAttendance);
router.get('/my-history', validate(querySchema, 'query'), getMyAttendance);

// Work Mode, Geofence & Home Location Endpoints
router.post('/home-location', registerHomeLocation);
router.put('/home-location/:userId/approve', authorize('admin', 'hr', 'super_admin'), approveHomeLocation);
router.put('/employee-schedule/:userId', authorize('admin', 'hr', 'super_admin'), updateEmployeeSchedule);
router.get('/work-mode-overview', authorize('admin', 'hr', 'super_admin'), getWorkModeOverview);

// Admin & HR Attendance Reports
router.get('/all', authorize('admin', 'hr'), validate(querySchema, 'query'), getAllAttendance);
router.get('/report', authorize('admin', 'hr'), getAttendanceReport);

export default router;
