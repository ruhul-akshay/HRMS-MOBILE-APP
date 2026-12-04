import Designation from '../models/Designation.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ROLES } from '../config/constants.js';

const DEFAULT_DESIGNATIONS = [
  { title: 'Software Engineer', department: 'Engineering', level: 'Mid', applicableRoles: ['employee'] },
  { title: 'Senior Software Engineer', department: 'Engineering', level: 'Senior', applicableRoles: ['employee'] },
  { title: 'Frontend Developer', department: 'Engineering', level: 'Mid', applicableRoles: ['employee'] },
  { title: 'Backend Engineer', department: 'Engineering', level: 'Mid', applicableRoles: ['employee'] },
  { title: 'Full Stack Developer', department: 'Engineering', level: 'Senior', applicableRoles: ['employee'] },
  { title: 'QA / Test Automation Engineer', department: 'Quality Assurance', level: 'Mid', applicableRoles: ['employee'] },
  { title: 'UI / UX Designer', department: 'Design', level: 'Mid', applicableRoles: ['employee'] },
  { title: 'Technical Team Lead', department: 'Engineering', level: 'Lead', applicableRoles: ['manager', 'employee'] },
  { title: 'Engineering Manager', department: 'Engineering', level: 'Manager', applicableRoles: ['manager'] },
  { title: 'Product Manager', department: 'Product', level: 'Senior', applicableRoles: ['manager', 'employee'] },
  { title: 'Project Delivery Manager', department: 'Operations', level: 'Manager', applicableRoles: ['manager'] },
  { title: 'HR Operations Lead', department: 'Human Resources', level: 'Senior', applicableRoles: ['hr'] },
  { title: 'HR Generalist / Executive', department: 'Human Resources', level: 'Mid', applicableRoles: ['hr', 'employee'] },
  { title: 'Business Analyst', department: 'Business', level: 'Mid', applicableRoles: ['employee'] },
  { title: 'Operations Associate', department: 'Operations', level: 'Junior', applicableRoles: ['employee'] },
];

/**
 * Get all designations for tenant (auto-seeds defaults if empty)
 */
export const getDesignations = asyncHandler(async (req, res, next) => {
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  // If no company context (e.g. Super Admin or preview), return existing or default designations
  if (!companyId) {
    const existingGlobal = await Designation.find({ isActive: true }).sort({ title: 1 });
    if (existingGlobal && existingGlobal.length > 0) {
      return res.status(200).json(ApiResponse.success(existingGlobal, 'Designations fetched successfully'));
    }
    return res.status(200).json(ApiResponse.success(DEFAULT_DESIGNATIONS, 'Default designations fetched'));
  }

  let designations = await Designation.find({ companyId, isActive: true }).sort({ title: 1 });

  // Auto-seed default industry designations if organization has none yet
  if (!designations || designations.length === 0) {
    try {
      const toInsert = DEFAULT_DESIGNATIONS.map((d) => ({
        ...d,
        companyId,
        isActive: true,
      }));
      await Designation.insertMany(toInsert, { ordered: false });
      designations = await Designation.find({ companyId, isActive: true }).sort({ title: 1 });
    } catch (e) {
      // Continue if partial duplicate key
      designations = await Designation.find({ companyId, isActive: true }).sort({ title: 1 });
    }
  }

  if (!designations || designations.length === 0) {
    designations = DEFAULT_DESIGNATIONS;
  }

  res.status(200).json(ApiResponse.success(designations, 'Designations fetched successfully'));
});

/**
 * Admin: Create a new designation
 */
export const createDesignation = asyncHandler(async (req, res, next) => {
  const { title, description, department, level, applicableRoles } = req.body;
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  if (!title || !title.trim()) {
    return next(new ApiError(400, 'Designation title is required'));
  }

  const existing = await Designation.findOne({
    title: { $regex: new RegExp(`^${title.trim()}$`, 'i') },
    companyId,
  });

  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      if (department) existing.department = department.trim();
      if (level) existing.level = level;
      if (description) existing.description = description.trim();
      await existing.save();
      return res.status(200).json(ApiResponse.success(existing, 'Designation re-activated successfully'));
    }
    return next(new ApiError(409, `Designation "${title.trim()}" already exists`));
  }

  const designation = await Designation.create({
    title: title.trim(),
    description: description?.trim() || '',
    department: department?.trim() || 'General',
    level: level || 'Mid',
    applicableRoles: Array.isArray(applicableRoles) && applicableRoles.length > 0 ? applicableRoles : ['employee'],
    companyId,
    isActive: true,
  });

  res.status(201).json(ApiResponse.success(designation, 'Designation created successfully'));
});

/**
 * Admin: Update an existing designation
 */
export const updateDesignation = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { title, description, department, level, applicableRoles, isActive } = req.body;
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  const designation = await Designation.findOne({ _id: id, companyId });
  if (!designation) {
    return next(new ApiError(404, 'Designation not found'));
  }

  if (title && title.trim() !== designation.title) {
    const existing = await Designation.findOne({
      _id: { $ne: id },
      title: { $regex: new RegExp(`^${title.trim()}$`, 'i') },
      companyId,
    });
    if (existing) {
      return next(new ApiError(409, `Another designation named "${title.trim()}" already exists`));
    }
    designation.title = title.trim();
  }

  if (description !== undefined) designation.description = description.trim();
  if (department !== undefined) designation.department = department.trim();
  if (level !== undefined) designation.level = level;
  if (applicableRoles !== undefined) designation.applicableRoles = applicableRoles;
  if (isActive !== undefined) designation.isActive = Boolean(isActive);

  await designation.save();

  res.status(200).json(ApiResponse.success(designation, 'Designation updated successfully'));
});

/**
 * Admin: Delete a designation
 */
export const deleteDesignation = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  const designation = await Designation.findOneAndDelete({ _id: id, companyId });
  if (!designation) {
    return next(new ApiError(404, 'Designation not found'));
  }

  res.status(200).json(ApiResponse.success(null, 'Designation deleted successfully'));
});
