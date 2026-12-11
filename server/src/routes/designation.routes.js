import { Router } from 'express';
import {
  getDesignations,
  createDesignation,
  updateDesignation,
  deleteDesignation,
} from '../controllers/designation.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const router = Router();

// Protect all designation routes
router.use(protect, requireTenant);

// Read designations (available for all authenticated organization members so dropdowns work)
router.get('/', getDesignations);

// Admin and HR CRUD operations
router.post('/', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.HR), createDesignation);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.HR), updateDesignation);
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.HR), deleteDesignation);

export default router;
