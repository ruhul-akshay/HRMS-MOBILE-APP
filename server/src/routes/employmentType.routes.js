import { Router } from 'express';
import {
  getEmploymentTypes,
  createEmploymentType,
  updateEmploymentType,
  deleteEmploymentType,
} from '../controllers/employmentType.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(protect, requireTenant);

// Read (available for all authenticated members for selection dropdowns)
router.get('/', getEmploymentTypes);

// Admin & HR CRUD
router.post('/', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.HR), createEmploymentType);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.HR), updateEmploymentType);
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.HR), deleteEmploymentType);

export default router;
