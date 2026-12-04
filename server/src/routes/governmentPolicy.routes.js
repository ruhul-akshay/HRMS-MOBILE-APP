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
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = express.Router();

router.use(protect);

router.get('/', getPolicies);
router.get('/summary', getComplianceSummary);
router.get('/:id', getPolicyById);
router.post('/:id/acknowledge', acknowledgePolicy);

// Super Admin / Admin / HR policy controls
router.post('/', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR), createPolicy);
router.put('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.HR), updatePolicy);
router.delete('/:id', authorize(ROLES.SUPER_ADMIN), deletePolicy);
router.put('/:id/company-control', authorize(ROLES.ADMIN, ROLES.HR, ROLES.SUPER_ADMIN), updateCompanyPolicyControl);
router.post('/sync-live', authorize(ROLES.ADMIN, ROLES.HR, ROLES.SUPER_ADMIN), syncLivePolicies);

export default router;
