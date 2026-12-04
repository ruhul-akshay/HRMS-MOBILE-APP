import express from 'express';
import { getAdminDashboard, getEmployeeDashboard } from '../controllers/dashboard.controller.js';
import { protect, managerOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/admin', managerOnly, getAdminDashboard);
router.get('/employee', getEmployeeDashboard);

export default router;
