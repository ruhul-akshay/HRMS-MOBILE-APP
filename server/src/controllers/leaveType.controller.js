import LeaveType from '../models/LeaveType.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

// GET /api/v1/leave-types
export const getLeaveTypes = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user.companyId;

  // Auto-seed standard default categories if none exist for this company
  await LeaveType.seedDefaults(companyId, req.user._id || req.user.id);

  const query = { companyId };
  if (req.query.activeOnly === 'true') {
    query.isActive = true;
  }

  const types = await LeaveType.find(query).sort({ createdAt: 1 });
  res.json(ApiResponse.success(types));
});

// POST /api/v1/leave-types
export const createLeaveType = asyncHandler(async (req, res, next) => {
  const companyId = req.companyId || req.user.companyId;
  const { name, code, description, annualQuota, isPaid, isActive, carryForwardAllowed, maxCarryForwardDays, color } = req.body;

  if (!name) {
    return next(new ApiError(400, 'Leave category name is required'));
  }

  // Generate code if not provided
  const generatedCode = (code || name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const existing = await LeaveType.findOne({ companyId, code: generatedCode });
  if (existing) {
    return next(new ApiError(400, `A leave category with code '${generatedCode}' already exists.`));
  }

  const leaveType = await LeaveType.create({
    companyId,
    name: name.trim(),
    code: generatedCode,
    description: description || '',
    annualQuota: Number(annualQuota) >= 0 ? Number(annualQuota) : 12,
    isPaid: isPaid !== undefined ? Boolean(isPaid) : true,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    carryForwardAllowed: Boolean(carryForwardAllowed),
    maxCarryForwardDays: Number(maxCarryForwardDays) || 0,
    color: color || '#4F46E5',
    createdBy: req.user._id || req.user.id,
  });

  res.status(201).json(ApiResponse.success(leaveType, 'Leave category created successfully'));
});

// PUT /api/v1/leave-types/:id
export const updateLeaveType = asyncHandler(async (req, res, next) => {
  const companyId = req.companyId || req.user.companyId;
  const leaveType = await LeaveType.findOne({ _id: req.params.id, companyId });

  if (!leaveType) {
    return next(new ApiError(404, 'Leave category not found'));
  }

  const { name, description, annualQuota, isPaid, isActive, carryForwardAllowed, maxCarryForwardDays, color } = req.body;

  if (name !== undefined) leaveType.name = name.trim();
  if (description !== undefined) leaveType.description = description;
  if (annualQuota !== undefined) leaveType.annualQuota = Math.max(0, Number(annualQuota));
  if (isPaid !== undefined) leaveType.isPaid = Boolean(isPaid);
  if (isActive !== undefined) leaveType.isActive = Boolean(isActive);
  if (carryForwardAllowed !== undefined) leaveType.carryForwardAllowed = Boolean(carryForwardAllowed);
  if (maxCarryForwardDays !== undefined) leaveType.maxCarryForwardDays = Math.max(0, Number(maxCarryForwardDays));
  if (color !== undefined) leaveType.color = color;

  await leaveType.save();
  res.json(ApiResponse.success(leaveType, 'Leave category updated successfully'));
});

// DELETE /api/v1/leave-types/:id
export const deleteLeaveType = asyncHandler(async (req, res, next) => {
  const companyId = req.companyId || req.user.companyId;
  const leaveType = await LeaveType.findOneAndDelete({ _id: req.params.id, companyId });

  if (!leaveType) {
    return next(new ApiError(404, 'Leave category not found'));
  }

  res.json(ApiResponse.success(null, 'Leave category deleted successfully'));
});
