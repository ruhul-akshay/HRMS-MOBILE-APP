import express from 'express';
import {
  getLeaveTypes,
  createLeaveType,
  updateLeaveType,
  deleteLeaveType,
} from '../controllers/leaveType.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

router.get('/', getLeaveTypes);
router.post('/', authorize('admin', 'hr', 'super_admin'), createLeaveType);
router.put('/:id', authorize('admin', 'hr', 'super_admin'), updateLeaveType);
router.delete('/:id', authorize('admin', 'hr', 'super_admin'), deleteLeaveType);

export default router;
