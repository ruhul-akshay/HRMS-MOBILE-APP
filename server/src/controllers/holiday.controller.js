import Holiday from '../models/Holiday.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

export const getAllHolidays = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  const query = { ...tenantFilter };

  if (req.query.year) {
    const start = new Date(req.query.year, 0, 1);
    const end = new Date(req.query.year, 11, 31, 23, 59, 59);
    query.date = { $gte: start, $lte: end };
  }
  const holidays = await Holiday.find(query).sort({ date: 1 });
  res.status(200).json(ApiResponse.success(holidays));
});

export const getHolidayById = asyncHandler(async (req, res, next) => {
  const holiday = await Holiday.findById(req.params.id);
  if (!holiday) return next(new ApiError(404, 'Holiday not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && holiday.companyId && req.companyId) {
    if (holiday.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Holiday belongs to another organization'));
    }
  }

  res.status(200).json(ApiResponse.success(holiday));
});

export const createHoliday = asyncHandler(async (req, res, next) => {
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  const companyId = isSuperAdmin ? (req.body.companyId || req.companyId) : req.companyId;

  if (!companyId) {
    return next(new ApiError(400, 'Organization ID is required to create a holiday'));
  }

  const holiday = await Holiday.create({
    ...req.body,
    companyId
  });
  res.status(201).json(ApiResponse.success(holiday, 'Holiday created', 201));
});

export const updateHoliday = asyncHandler(async (req, res, next) => {
  const targetHoliday = await Holiday.findById(req.params.id);
  if (!targetHoliday) return next(new ApiError(404, 'Holiday not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && targetHoliday.companyId && req.companyId) {
    if (targetHoliday.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Holiday belongs to another organization'));
    }
  }

  const updates = { ...req.body };
  if (!isSuperAdmin) delete updates.companyId;

  const holiday = await Holiday.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  res.status(200).json(ApiResponse.success(holiday, 'Holiday updated'));
});

export const deleteHoliday = asyncHandler(async (req, res, next) => {
  const targetHoliday = await Holiday.findById(req.params.id);
  if (!targetHoliday) return next(new ApiError(404, 'Holiday not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && targetHoliday.companyId && req.companyId) {
    if (targetHoliday.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Holiday belongs to another organization'));
    }
  }

  await Holiday.findByIdAndDelete(req.params.id);
  res.status(200).json(ApiResponse.success(null, 'Holiday deleted'));
});
