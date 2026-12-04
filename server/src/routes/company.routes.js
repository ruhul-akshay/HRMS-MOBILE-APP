import express from 'express';
import {
  getCompanies,
  getCompany,
  createCompany,
  updateCompany,
  toggleCompanyStatus,
  deleteCompany,
  createCompanyAdmin,
  assignPlanToCompany,
  getMySubscription
} from '../controllers/company.controller.js';
import { protect, superAdminOnly, requireTenant, managerOnly } from '../middleware/auth.js';

const router = express.Router();

// HR / Admin subscription details endpoint (Reflected to HR/Admin)
router.get('/my/subscription', protect, requireTenant, managerOnly, getMySubscription);

// Super Admin only routes below
router.use(protect, superAdminOnly);

router.route('/')
  .get(getCompanies)
  .post(createCompany);

router.route('/:id')
  .get(getCompany)
  .put(updateCompany)
  .delete(deleteCompany);

router.patch('/:id/status', toggleCompanyStatus);
router.post('/:id/admin', createCompanyAdmin);
router.post('/:id/assign-plan', assignPlanToCompany);

export default router;
