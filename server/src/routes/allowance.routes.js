import express from 'express';
import {
  applyAllowance,
  getMyAllowances,
  getAllAllowances,
  updateAllowanceStatus
} from '../controllers/allowance.controller.js';
import { protect, requireTenant, managerOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

// Employee routes
router.post('/', applyAllowance);
router.get('/my', getMyAllowances);

// Admin / HR routes
router.get('/', managerOnly, getAllAllowances);
router.patch('/:id/status', managerOnly, updateAllowanceStatus);

export default router;
