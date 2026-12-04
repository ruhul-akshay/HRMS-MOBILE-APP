import express from 'express';
import { protect, authorize, requireTenant, managerOnly } from '../middleware/auth.js';
import { submitExpense, getMyExpenses, getAllExpenses, updateExpenseStatus } from '../controllers/expense.controller.js';
import { requireFeature } from '../middleware/featureToggle.js';

const router = express.Router();
router.use(protect);
router.use(requireTenant);

router.post('/',              requireFeature('expenses.apply'), submitExpense);
router.get('/my',             getMyExpenses);
router.get('/',               managerOnly, getAllExpenses);
router.patch('/:id/status',   managerOnly, updateExpenseStatus);

export default router;
