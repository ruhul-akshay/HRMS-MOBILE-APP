import mongoose from 'mongoose';
import Plan from '../models/Plan.js';
import PromoCode from '../models/PromoCode.js';
import Company from '../models/Company.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

// @desc    Get all active plans (for selection / pricing page)
// @route   GET /api/v1/plans
// @access  Public / Authenticated
export const getPlans = asyncHandler(async (req, res) => {
  const { billingModel } = req.query;
  const filter = { isActive: true };
  if (billingModel) filter.billingModel = billingModel;

  const plans = await Plan.find(filter).sort({ sortOrder: 1, price: 1 });

  res.status(200).json(ApiResponse.success(plans));
});

// @desc    Validate promo code
// @route   POST /api/v1/plans/validate-promo
// @access  Public / Authenticated
export const validatePromoCode = asyncHandler(async (req, res, next) => {
  const { promoCode, basePrice } = req.body;
  if (!promoCode) {
    return next(new ApiError(400, 'Promo code is required'));
  }

  const cleanCode = promoCode.trim().toUpperCase();
  const promo = await PromoCode.findOne({ code: cleanCode, isActive: true });

  if (!promo) {
    return next(new ApiError(400, `Promo code "${cleanCode}" is invalid or expired`));
  }

  if (promo.expiresAt && new Date(promo.expiresAt) < new Date()) {
    return next(new ApiError(400, `Promo code "${cleanCode}" has expired.`));
  }

  if (promo.maxUses > 0 && promo.usedCount >= promo.maxUses) {
    return next(new ApiError(400, `Promo code "${cleanCode}" usage limit reached.`));
  }

  const price = Number(basePrice) || 0;
  let discountAmount = 0;

  if (promo.discountType === 'percent') {
    discountAmount = Math.round((price * promo.discountValue) / 100);
  } else if (promo.discountType === 'flat') {
    discountAmount = Math.min(price, promo.discountValue);
  }

  const finalPrice = Math.max(0, price - discountAmount);

  res.status(200).json(
    ApiResponse.success({
      valid: true,
      code: cleanCode,
      description: promo.description,
      discountPercent: promo.discountType === 'percent' ? promo.discountValue : null,
      discountAmount,
      finalPrice,
      message: `Coupon "${cleanCode}" applied successfully!`,
    })
  );
});

// @desc    Get all plans including inactive (Super Admin)
// @route   GET /api/v1/plans/all
// @access  Super Admin
export const getAllPlans = asyncHandler(async (req, res) => {
  const plans = await Plan.find().sort({ sortOrder: 1, createdAt: -1 });

  let countMap = {};
  try {
    const planCounts = await Company.aggregate([
      { $match: { planId: { $ne: null } } },
      { $group: { _id: '$planId', count: { $sum: 1 } } }
    ]);
    planCounts.forEach(p => { 
      if (p._id) countMap[p._id.toString()] = p.count; 
    });
  } catch (_) {}

  const enriched = plans.map(p => ({
    ...p.toObject(),
    subscribedCompaniesCount: countMap[p._id.toString()] || 0
  }));

  res.status(200).json(ApiResponse.success(enriched));
});

// @desc    Get single plan by ID
// @route   GET /api/v1/plans/:id
// @access  Super Admin / Authenticated
export const getPlanById = asyncHandler(async (req, res, next) => {
  const plan = await Plan.findById(req.params.id);
  if (!plan) return next(new ApiError(404, 'Plan not found'));
  res.status(200).json(ApiResponse.success(plan));
});

// @desc    Create new customizable plan
// @route   POST /api/v1/plans
// @access  Super Admin
export const createPlan = asyncHandler(async (req, res, next) => {
  const { name } = req.body;
  if (!name) {
    return next(new ApiError(400, 'Plan name is required'));
  }

  const existing = await Plan.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } });
  if (existing) {
    return next(new ApiError(409, `A plan named "${name}" already exists`));
  }

  const code = req.body.code || (name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now());

  let createdById = undefined;
  if (req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
    createdById = req.user._id;
  } else {
    const dbAdmin = await User.findOne({ role: 'super_admin' }) || await User.findOne();
    if (dbAdmin) createdById = dbAdmin._id;
  }

  const plan = await Plan.create({
    ...req.body,
    name: name.trim(),
    code,
    price: req.body.price !== undefined ? Number(req.body.price) : Number(req.body.yearlyPrice || req.body.monthlyPrice || 0),
    createdBy: createdById,
  });

  await AuditLog.log({
    companyId: null,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: 'PLAN_CREATED',
    module: 'plan',
    targetDescription: `Created plan "${plan.name}" (₹${plan.price})`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(201).json(ApiResponse.success(plan, 'Subscription plan created successfully', 201));
});

// @desc    Update plan
// @route   PUT /api/v1/plans/:id
// @access  Super Admin
export const updatePlan = asyncHandler(async (req, res, next) => {
  const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!plan) return next(new ApiError(404, 'Plan not found'));

  await AuditLog.log({
    companyId: null,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: 'PLAN_UPDATED',
    module: 'plan',
    targetDescription: `Updated plan "${plan.name}"`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(200).json(ApiResponse.success(plan, 'Plan updated successfully'));
});

// @desc    Toggle plan active status
// @route   PATCH /api/v1/plans/:id/status
// @access  Super Admin
export const togglePlanStatus = asyncHandler(async (req, res, next) => {
  const plan = await Plan.findById(req.params.id);
  if (!plan) return next(new ApiError(404, 'Plan not found'));

  plan.isActive = !plan.isActive;
  await plan.save();

  await AuditLog.log({
    companyId: null,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: plan.isActive ? 'PLAN_PUBLISHED' : 'PLAN_DEACTIVATED',
    module: 'plan',
    targetDescription: `Plan "${plan.name}" ${plan.isActive ? 'published' : 'deactivated'}`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(200).json(ApiResponse.success(plan, `Plan ${plan.isActive ? 'activated' : 'deactivated'}`));
});

// @desc    Delete plan
// @route   DELETE /api/v1/plans/:id
// @access  Super Admin
export const deletePlan = asyncHandler(async (req, res, next) => {
  const plan = await Plan.findById(req.params.id);
  if (!plan) return next(new ApiError(404, 'Plan not found'));

  try {
    const count = await Company.countDocuments({ planId: plan._id });
    if (count > 0) {
      return next(new ApiError(400, `Cannot delete plan: ${count} companies are actively subscribed. Please deactivate it instead.`));
    }
  } catch (_) {}

  await plan.deleteOne();
  res.status(200).json(ApiResponse.success(null, 'Plan deleted successfully'));
});
