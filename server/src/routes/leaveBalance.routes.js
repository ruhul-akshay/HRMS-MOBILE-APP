import express from 'express';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import {
  getMyLeaveBalance,
  getUserLeaveBalance,
  getAllLeaveBalances,
  updateUserLeaveBalance,
  adjustLeaveBalance,
  bulkAdjustLeaveBalances,
  getLeavePolicy,
  updateLeavePolicy,
  previewCarryForward,
  executeCarryForward,
  deleteUserLeaveBalance,
} from '../controllers/leaveBalance.controller.js';

const router = express.Router();
router.use(protect);
router.use(requireTenant);

// Current user's balance
router.get('/my', getMyLeaveBalance);

// Company Leave & Carry Forward Policy
router.get('/policy', authorize('admin', 'hr', 'super_admin'), getLeavePolicy);
router.put('/policy', authorize('admin', 'hr', 'super_admin'), updateLeavePolicy);

// Bulk operations
router.post('/bulk-adjust', authorize('admin', 'hr', 'super_admin'), bulkAdjustLeaveBalances);

// Carry forward rollover preview & execution
router.post('/carry-forward/preview', authorize('admin', 'hr', 'super_admin'), previewCarryForward);
router.post('/carry-forward/execute', authorize('admin', 'hr', 'super_admin'), executeCarryForward);

// All employee balances for a year
router.get('/', authorize('admin', 'hr', 'super_admin'), getAllLeaveBalances);

// Specific employee balance management
router.get('/:userId', authorize('admin', 'hr', 'super_admin'), getUserLeaveBalance);
router.put('/:userId', authorize('admin', 'hr', 'super_admin'), updateUserLeaveBalance);
router.patch('/:userId/adjust', authorize('admin', 'hr', 'super_admin'), adjustLeaveBalance);
router.delete('/:userId', authorize('admin', 'hr', 'super_admin'), deleteUserLeaveBalance);

export default router;
