import express from 'express';
import {
  getRoleMatrix,
  getOrganizationRoleUsers,
  updateUserPermissions,
} from '../controllers/rolePermission.controller.js';
import { protect, adminOnly, managerOnly, requireTenant } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

// View role matrix
router.get('/matrix', getRoleMatrix);

// View organization users and their effective permissions (Admin & HR)
router.get('/users', managerOnly, getOrganizationRoleUsers);

// Admin only: customize permissions for HR or Employees in their organization
router.put('/users/:id', adminOnly, updateUserPermissions);

export default router;
