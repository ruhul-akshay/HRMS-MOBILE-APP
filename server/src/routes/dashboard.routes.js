import express from 'express';
import { getAdminDashboard, getEmployeeDashboard } from '../controllers/dashboard.controller.js';
import { protect, managerOnly, requireTenant } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

router.get('/admin', managerOnly, getAdminDashboard);
router.get('/employee', getEmployeeDashboard);

export default router;
