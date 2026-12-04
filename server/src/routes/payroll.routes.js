import express from 'express';
import {
  getMyPayroll,
  getAllPayroll,
  getPayslip,
  generatePayslip,
  publishPayslip,
  markPayslipPaid,
  getPayrollSummary
} from '../controllers/payroll.controller.js';
import { protect, managerOnly, requireTenant } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

router.get('/my', getMyPayroll);
router.get('/summary', managerOnly, getPayrollSummary);
router.get('/', managerOnly, getAllPayroll);
router.post('/', managerOnly, generatePayslip);
router.get('/:id', getPayslip);
router.patch('/:id/publish', managerOnly, publishPayslip);
router.patch('/:id/paid', managerOnly, markPayslipPaid);

export default router;
