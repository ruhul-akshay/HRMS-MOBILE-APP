import express from 'express';
import {
  getPolicies,
  getPolicyById,
  updateCompanyPolicyControl,
  acknowledgePolicy,
  syncLivePolicies,
  getComplianceSummary,
  createPolicy,
  updatePolicy,
  deletePolicy,
} from '../controllers/governmentPolicy.controller.js';
import { protect, authorize, superAdminOnly, requireTenant } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = express.Router();

router.use(protect, requireTenant);

router.get('/', getPolicies);
router.get('/summary', getComplianceSummary);
router.get('/:id', getPolicyById);
router.post('/:id/acknowledge', acknowledgePolicy);

// Super Admin ONLY: global statutory policy catalog modifications
router.post('/', superAdminOnly, createPolicy);
router.put('/:id', superAdminOnly, updatePolicy);
router.delete('/:id', superAdminOnly, deletePolicy);

// Company Admin / HR / Super Admin: tenant-scoped compliance override & sync
router.put('/:id/company-control', authorize(ROLES.ADMIN, ROLES.HR, ROLES.SUPER_ADMIN), updateCompanyPolicyControl);
router.post('/sync-live', authorize(ROLES.ADMIN, ROLES.HR, ROLES.SUPER_ADMIN), syncLivePolicies);

export default router;
