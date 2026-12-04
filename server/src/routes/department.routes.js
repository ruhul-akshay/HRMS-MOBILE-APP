import express from 'express';
import { getAllDepartments, getDepartmentById, createDepartment, updateDepartment, deleteDepartment } from '../controllers/department.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getAllDepartments)
  .post(authorize('admin', 'hr', 'super_admin'), createDepartment);

router.route('/:id')
  .get(getDepartmentById)
  .put(authorize('admin', 'hr', 'super_admin'), updateDepartment)
  .delete(authorize('admin', 'hr', 'super_admin'), deleteDepartment);

export default router;
