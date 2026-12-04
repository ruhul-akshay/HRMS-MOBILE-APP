import express from 'express';
import {
  getSuperAdminDashboard,
  getAllAdmins,
  getSystemHealth,
  getSuperAdminReports,
  getPlatformSettings,
  updatePlatformSettings,
} from '../controllers/superadmin.controller.js';
import { protect, superAdminOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, superAdminOnly);

router.get('/dashboard', getSuperAdminDashboard);
router.get('/reports', getSuperAdminReports);
router.get('/admins', getAllAdmins);
router.get('/health', getSystemHealth);
router.get('/settings', getPlatformSettings);
router.put('/settings', updatePlatformSettings);

export default router;
