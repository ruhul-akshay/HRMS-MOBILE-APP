import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getTenantFilter } from '../middleware/auth.js';
import { getPaginationParams } from '../utils/helpers.js';

// GET /api/v1/audit-logs
export const getAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const filter = { ...getTenantFilter(req) };

  if (req.query.module)  filter.module = req.query.module;
  if (req.query.action)  filter.action = req.query.action;
  if (req.query.actorId) filter.actor  = req.query.actorId;
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to)   filter.createdAt.$lte = new Date(req.query.to);
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('actor', 'firstName lastName employeeId role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  res.json(ApiResponse.success({ logs, total, page, limit }));
});

// GET /api/v1/audit-logs/modules  — distinct modules for filter dropdown
export const getAuditModules = asyncHandler(async (req, res) => {
  const filter = getTenantFilter(req);
  const modules = await AuditLog.distinct('module', filter);
  res.json(ApiResponse.success(modules));
});
