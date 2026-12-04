import express from 'express';
import {
  getPromoCodes,
  validatePromoCode,
  createPromoCode,
  updatePromoCode,
  togglePromoStatus,
  deletePromoCode,
} from '../controllers/promocode.controller.js';
import { protect, superAdminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, getPromoCodes);
router.post('/validate', protect, validatePromoCode);

// Super Admin only routes
router.post('/', protect, superAdminOnly, createPromoCode);
router.put('/:id', protect, superAdminOnly, updatePromoCode);
router.patch('/:id/status', protect, superAdminOnly, togglePromoStatus);
router.delete('/:id', protect, superAdminOnly, deletePromoCode);

export default router;
