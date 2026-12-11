import express from 'express';
import { getReportAnalytics } from '../controllers/report.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = express.Router();

router.use(protect, requireTenant);

// Accessible by Admin, HR, and Super Admin
router.get(
  '/analytics',
  authorize(ROLES.ADMIN, ROLES.HR, ROLES.SUPER_ADMIN),
  getReportAnalytics
);

// Alias for summary
router.get(
  '/summary',
  authorize(ROLES.ADMIN, ROLES.HR, ROLES.SUPER_ADMIN),
  getReportAnalytics
);

export default router;
