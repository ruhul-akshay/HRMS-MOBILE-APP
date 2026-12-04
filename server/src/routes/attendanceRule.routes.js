import express from 'express';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { getAttendanceRule, updateAttendanceRule } from '../controllers/attendanceRule.controller.js';

const router = express.Router();
router.use(protect, requireTenant);

router.get('/',  getAttendanceRule);
router.put('/',  authorize('admin', 'hr', 'super_admin'), updateAttendanceRule);

export default router;
