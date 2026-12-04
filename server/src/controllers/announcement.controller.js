import Announcement from '../models/Announcement.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter } from '../middleware/auth.js';
import { ROLES } from '../config/constants.js';

export const getAllAnnouncements = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  const query = { ...tenantFilter, isActive: true };

  // Employees can only see announcements targeted at their role or all
  if (req.user.role === ROLES.EMPLOYEE) {
    query.targetRoles = { $in: [req.user.role, 'all'] };
    query.$or = [{ expiresAt: { $exists: false } }, { expiresAt: { $gte: new Date() } }];
  }

  const announcements = await Announcement.find(query).populate('author', 'firstName lastName').sort({ createdAt: -1 });
  res.status(200).json(ApiResponse.success(announcements));
});

export const getAnnouncementById = asyncHandler(async (req, res, next) => {
  const announcement = await Announcement.findById(req.params.id).populate('author', 'firstName lastName');
  if (!announcement) return next(new ApiError(404, 'Announcement not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && announcement.companyId && req.companyId) {
    if (announcement.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Announcement belongs to another organization'));
    }
  }

  res.status(200).json(ApiResponse.success(announcement));
});

export const createAnnouncement = asyncHandler(async (req, res, next) => {
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  const companyId = isSuperAdmin ? (req.body.companyId || req.companyId) : req.companyId;

  if (!companyId) {
    return next(new ApiError(400, 'Organization ID is required to create an announcement'));
  }

  const data = {
    ...req.body,
    author: req.user.id,
    companyId
  };
  const announcement = await Announcement.create(data);
  res.status(201).json(ApiResponse.success(announcement, 'Announcement created', 201));
});

export const updateAnnouncement = asyncHandler(async (req, res, next) => {
  const targetAnnouncement = await Announcement.findById(req.params.id);
  if (!targetAnnouncement) return next(new ApiError(404, 'Announcement not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && targetAnnouncement.companyId && req.companyId) {
    if (targetAnnouncement.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Announcement belongs to another organization'));
    }
  }

  const updates = { ...req.body };
  if (!isSuperAdmin) delete updates.companyId;

  const announcement = await Announcement.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  res.status(200).json(ApiResponse.success(announcement, 'Announcement updated'));
});

export const deleteAnnouncement = asyncHandler(async (req, res, next) => {
  const targetAnnouncement = await Announcement.findById(req.params.id);
  if (!targetAnnouncement) return next(new ApiError(404, 'Announcement not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  if (!isSuperAdmin && targetAnnouncement.companyId && req.companyId) {
    if (targetAnnouncement.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: Announcement belongs to another organization'));
    }
  }

  await Announcement.findByIdAndDelete(req.params.id);
  res.status(200).json(ApiResponse.success(null, 'Announcement deleted'));
});
