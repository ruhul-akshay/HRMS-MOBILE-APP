import EmploymentType from '../models/EmploymentType.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const DEFAULT_EMPLOYMENT_TYPES = [
  { title: 'Full-Time', description: 'Standard permanent corporate employee with full company benefits', color: '#4F46E5' },
  { title: 'Part-Time', description: 'Defined working hours per week, pro-rated statutory leaves', color: '#059669' },
  { title: 'Contract', description: 'Fixed-term employment based on project contract agreement', color: '#D97706' },
  { title: 'Intern', description: 'College graduate trainee or student intern on stipend', color: '#7C3AED' },
  { title: 'Probation', description: 'New recruit under probation period prior to confirmation', color: '#EA580C' },
  { title: 'Temporary', description: 'Short-term workforce support for seasonal operations', color: '#0284C7' },
  { title: 'Consultant', description: 'External domain expert or specialized advisory consultant', color: '#DB2777' },
];

/**
 * Get all employment types for tenant (auto-seeds defaults if empty)
 */
export const getEmploymentTypes = asyncHandler(async (req, res) => {
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  if (!companyId) {
    const existingGlobal = await EmploymentType.find({ isActive: true }).sort({ title: 1 });
    if (existingGlobal && existingGlobal.length > 0) {
      return res.status(200).json(ApiResponse.success(existingGlobal, 'Employment types fetched'));
    }
    return res.status(200).json(ApiResponse.success(DEFAULT_EMPLOYMENT_TYPES, 'Default employment types fetched'));
  }

  let types = await EmploymentType.find({ companyId, isActive: true }).sort({ title: 1 });

  // Auto-seed defaults if organization has none yet
  if (!types || types.length === 0) {
    try {
      const toInsert = DEFAULT_EMPLOYMENT_TYPES.map((t) => ({
        ...t,
        companyId,
        isActive: true,
      }));
      await EmploymentType.insertMany(toInsert, { ordered: false });
      types = await EmploymentType.find({ companyId, isActive: true }).sort({ title: 1 });
    } catch (_) {
      types = await EmploymentType.find({ companyId, isActive: true }).sort({ title: 1 });
    }
  }

  if (!types || types.length === 0) {
    types = DEFAULT_EMPLOYMENT_TYPES;
  }

  res.status(200).json(ApiResponse.success(types, 'Employment types fetched successfully'));
});

/**
 * Create a new employment type
 */
export const createEmploymentType = asyncHandler(async (req, res, next) => {
  const { title, description, color } = req.body;
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  if (!title || !title.trim()) {
    return next(new ApiError(400, 'Employment type title is required'));
  }

  const existing = await EmploymentType.findOne({
    title: { $regex: new RegExp(`^${title.trim()}$`, 'i') },
    companyId,
  });

  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      if (description) existing.description = description.trim();
      if (color) existing.color = color;
      await existing.save();
      return res.status(200).json(ApiResponse.success(existing, 'Employment type re-activated successfully'));
    }
    return next(new ApiError(409, `Employment type "${title.trim()}" already exists`));
  }

  const newType = await EmploymentType.create({
    title: title.trim(),
    description: description?.trim() || '',
    color: color || '#4F46E5',
    companyId,
    isActive: true,
  });

  res.status(201).json(ApiResponse.success(newType, 'Employment type created successfully'));
});

/**
 * Update an existing employment type
 */
export const updateEmploymentType = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { title, description, color, isActive } = req.body;
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  const type = await EmploymentType.findOne({ _id: id, companyId });
  if (!type) {
    return next(new ApiError(404, 'Employment type not found'));
  }

  if (title && title.trim() !== type.title) {
    const existing = await EmploymentType.findOne({
      _id: { $ne: id },
      title: { $regex: new RegExp(`^${title.trim()}$`, 'i') },
      companyId,
    });
    if (existing) {
      return next(new ApiError(409, `Another employment type named "${title.trim()}" already exists`));
    }
    type.title = title.trim();
  }

  if (description !== undefined) type.description = description.trim();
  if (color !== undefined) type.color = color;
  if (isActive !== undefined) type.isActive = Boolean(isActive);

  await type.save();

  res.status(200).json(ApiResponse.success(type, 'Employment type updated successfully'));
});

/**
 * Delete an employment type
 */
export const deleteEmploymentType = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  let companyId = req.companyId;
  if (!companyId && req.user?.companyId) {
    companyId = req.user.companyId?._id || req.user.companyId;
  }

  const type = await EmploymentType.findOneAndDelete({ _id: id, companyId });
  if (!type) {
    return next(new ApiError(404, 'Employment type not found'));
  }

  res.status(200).json(ApiResponse.success(null, 'Employment type deleted successfully'));
});
