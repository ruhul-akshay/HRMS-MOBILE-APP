import express from 'express';
import {
  applyOutDuty,
  getMyOutDuties,
  getAllOutDuties,
  updateOutDutyStatus
} from '../controllers/outduty.controller.js';
import { protect, requireTenant, managerOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

// Employee routes
router.post('/', applyOutDuty);
router.get('/my', getMyOutDuties);

// Admin / HR routes
router.get('/', managerOnly, getAllOutDuties);
router.patch('/:id/status', managerOnly, updateOutDutyStatus);

export default router;
