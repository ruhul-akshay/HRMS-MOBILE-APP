import express from 'express';
import {
  applyLoan,
  getMyLoans,
  getAllLoans,
  updateLoanStatus
} from '../controllers/loan.controller.js';
import { protect, requireTenant, managerOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

// Employee routes
router.post('/', applyLoan);
router.get('/my', getMyLoans);

// Admin / HR routes
router.get('/', managerOnly, getAllLoans);
router.patch('/:id/status', managerOnly, updateLoanStatus);

export default router;
