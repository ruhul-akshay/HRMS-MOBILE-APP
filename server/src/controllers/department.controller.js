import Department from '../models/Department.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

const DEFAULT_DEPARTMENTS = [
  { name: 'Engineering', description: 'Software engineering, QA, DevOps and infrastructure' },
  { name: 'Human Resources', description: 'Talent acquisition, employee relations, and payroll' },
  { name: 'Product & Design', description: 'Product roadmap, UX research, and UI design' },
  { name: 'Sales & Business Dev', description: 'Enterprise sales, client acquisition, and partnerships' },
  { name: 'Marketing', description: 'Brand marketing, digital campaigns, and social media' },
  { name: 'Operations', description: 'Day-to-day operations and project management' },
  { name: 'Finance & Accounts', description: 'Corporate finance, taxation, and accounting' },
  { name: 'Customer Support', description: 'Customer success and technical client support' },
];

export const getAllDepartments = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  let departments = await Department.find(tenantFilter).populate('head', 'firstName lastName email').sort({ name: 1 });

  // Auto-seed default departments if none exist for tenant
  if (!departments || departments.length === 0) {
    let companyId = req.companyId;
    if (!companyId && req.user?.companyId) {
      companyId = req.user.companyId?._id || req.user.companyId;
    }
    if (companyId) {
      try {
        const toInsert = DEFAULT_DEPARTMENTS.map((d) => ({
          ...d,
          companyId,
          isActive: true,
        }));
        await Department.insertMany(toInsert, { ordered: false });
        departments = await Department.find(tenantFilter).populate('head', 'firstName lastName email').sort({ name: 1 });
      } catch (e) {
        departments = await Department.find(tenantFilter).populate('head', 'firstName lastName email').sort({ name: 1 });
      }
    }
  }

  const result = [];
  for (const dept of departments) {
    const employeeCount = await User.countDocuments({ department: dept._id, isActive: true });
    result.push({ ...dept.toObject(), employeeCount });
  }
  res.status(200).json(ApiResponse.success(result));
});

export const getDepartmentById = asyncHandler(async (req, res, next) => {
  const department = await Department.findById(req.params.id).populate('head', 'firstName lastName email');
  if (!department) return next(new ApiError(404, 'Department not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && department.companyId && req.companyId) {
    if (department.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Department belongs to another organization'));
    }
  }

  const employeeCount = await User.countDocuments({ department: department._id, isActive: true });
  res.status(200).json(ApiResponse.success({ ...department.toObject(), employeeCount }));
});

export const createDepartment = asyncHandler(async (req, res, next) => {
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  let companyId = isSuperAdmin ? (req.body.companyId || req.companyId) : req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  if (!companyId) {
    return next(new ApiError(400, 'Organization ID is required to create a department'));
  }

  const department = await Department.create({
    ...req.body,
    companyId
  });
  res.status(201).json(ApiResponse.success(department, 'Department created', 201));
});

export const updateDepartment = asyncHandler(async (req, res, next) => {
  const targetDept = await Department.findById(req.params.id);
  if (!targetDept) return next(new ApiError(404, 'Department not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && targetDept.companyId && req.companyId) {
    if (targetDept.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Department belongs to another organization'));
    }
  }

  const updates = { ...req.body };
  if (!isSuperAdmin) delete updates.companyId;

  const department = await Department.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  res.status(200).json(ApiResponse.success(department, 'Department updated'));
});

export const deleteDepartment = asyncHandler(async (req, res, next) => {
  const targetDept = await Department.findById(req.params.id);
  if (!targetDept) return next(new ApiError(404, 'Department not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && targetDept.companyId && req.companyId) {
    if (targetDept.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Department belongs to another organization'));
    }
  }

  await Department.findByIdAndDelete(req.params.id);
  res.status(200).json(ApiResponse.success(null, 'Department deleted'));
});
