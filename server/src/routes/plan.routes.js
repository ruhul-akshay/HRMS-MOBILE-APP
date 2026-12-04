import express from 'express';
import {
  getPlans,
  getAllPlans,
  getPlanById,
  createPlan,
  updatePlan,
  togglePlanStatus,
  deletePlan,
  validatePromoCode
} from '../controllers/plan.controller.js';
import { protect, superAdminOnly } from '../middleware/auth.js';

const router = express.Router();

// Public / Authenticated route to view available active plans & validate promo
router.get('/', protect, getPlans);
router.post('/validate-promo', protect, validatePromoCode);

// Super Admin routes
router.get('/all', protect, superAdminOnly, getAllPlans);
router.post('/', protect, superAdminOnly, createPlan);
router.get('/:id', protect, getPlanById);
router.put('/:id', protect, superAdminOnly, updatePlan);
router.patch('/:id/status', protect, superAdminOnly, togglePlanStatus);
router.delete('/:id', protect, superAdminOnly, deletePlan);

export default router;
