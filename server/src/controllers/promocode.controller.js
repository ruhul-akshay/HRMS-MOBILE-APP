import mongoose from 'mongoose';
import PromoCode from '../models/PromoCode.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

// @desc    Get all promo codes (Super Admin or list of active for HR)
// @route   GET /api/v1/promocodes
// @access  Authenticated
export const getPromoCodes = asyncHandler(async (req, res) => {
  const promos = await PromoCode.find().sort({ createdAt: -1 });

  res.status(200).json(ApiResponse.success(promos));
});

// @desc    Validate and apply promo code (HR or Super Admin)
// @route   POST /api/v1/promocodes/validate
// @access  Authenticated
export const validatePromoCode = asyncHandler(async (req, res, next) => {
  const { promoCode, basePrice } = req.body;

  if (!promoCode) {
    return next(new ApiError(400, 'Promo code is required'));
  }

  const cleanCode = promoCode.trim().toUpperCase();
  const promo = await PromoCode.findOne({ code: cleanCode, isActive: true });

  if (!promo) {
    return next(new ApiError(400, `Coupon "${cleanCode}" is invalid, disabled, or expired.`));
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
      code: promo.code,
      description: promo.description,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      discountAmount,
      basePrice: price,
      finalPrice,
      message: `Coupon "${promo.code}" applied! You saved ₹${discountAmount.toLocaleString('en-IN')}`,
    })
  );
});

// @desc    Create promo code
// @route   POST /api/v1/promocodes
// @access  Super Admin
export const createPromoCode = asyncHandler(async (req, res, next) => {
  const { code, discountValue, discountType } = req.body;
  if (!code || discountValue === undefined) {
    return next(new ApiError(400, 'Coupon code and discount value are required'));
  }

  const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
  const existing = await PromoCode.findOne({ code: cleanCode });
  if (existing) {
    return next(new ApiError(409, `Coupon "${cleanCode}" already exists`));
  }

  let createdById = undefined;
  if (req.user?._id && mongoose.Types.ObjectId.isValid(req.user._id)) {
    createdById = req.user._id;
  } else {
    const dbAdmin = (await User.findOne({ role: 'super_admin' })) || (await User.findOne());
    if (dbAdmin) createdById = dbAdmin._id;
  }

  const promo = await PromoCode.create({
    ...req.body,
    code: cleanCode,
    discountValue: Number(discountValue),
    discountType: discountType || 'percent',
    createdBy: createdById,
    isActive: true,
  });

  await AuditLog.log({
    actor: req.user?._id || createdById,
    actorRole: req.user?.role || 'super_admin',
    actorEmail: req.user?.email,
    actorName: req.user ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() : 'Super Admin',
    action: 'PROMO_CREATED',
    module: 'billing',
    targetType: 'PromoCode',
    targetId: promo._id,
    targetDescription: `Created promo code "${promo.code}" (${promo.discountValue}${promo.discountType === 'percent' ? '%' : ' INR'})`,
    ipAddress: req.ip,
  });

  res.status(201).json(ApiResponse.success(promo, 'Promo code created successfully', 201));
});

// @desc    Update promo code
// @route   PUT /api/v1/promocodes/:id
// @access  Super Admin
export const updatePromoCode = asyncHandler(async (req, res, next) => {
  const promo = await PromoCode.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!promo) return next(new ApiError(404, 'Promo code not found'));
  res.status(200).json(ApiResponse.success(promo, 'Promo code updated successfully'));
});

// @desc    Toggle promo code status
// @route   PATCH /api/v1/promocodes/:id/status
// @access  Super Admin
export const togglePromoStatus = asyncHandler(async (req, res, next) => {
  const promo = await PromoCode.findById(req.params.id);
  if (!promo) return next(new ApiError(404, 'Promo code not found'));

  promo.isActive = !promo.isActive;
  await promo.save();

  await AuditLog.log({
    actor: req.user?._id,
    actorRole: req.user?.role || 'super_admin',
    actorEmail: req.user?.email,
    actorName: req.user ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() : 'Super Admin',
    action: promo.isActive ? 'PROMO_ENABLED' : 'PROMO_DISABLED',
    module: 'billing',
    targetType: 'PromoCode',
    targetId: promo._id,
    targetDescription: `${promo.isActive ? 'Enabled' : 'Disabled'} promo code "${promo.code}"`,
    ipAddress: req.ip,
  });

  res.status(200).json(ApiResponse.success(promo, `Coupon ${promo.isActive ? 'enabled' : 'disabled'}`));
});

// @desc    Delete promo code
// @route   DELETE /api/v1/promocodes/:id
// @access  Super Admin
export const deletePromoCode = asyncHandler(async (req, res, next) => {
  const promo = await PromoCode.findByIdAndDelete(req.params.id);
  if (!promo) return next(new ApiError(404, 'Promo code not found'));

  await AuditLog.log({
    actor: req.user?._id,
    actorRole: req.user?.role || 'super_admin',
    actorEmail: req.user?.email,
    actorName: req.user ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() : 'Super Admin',
    action: 'PROMO_DELETED',
    module: 'billing',
    targetType: 'PromoCode',
    targetId: promo._id,
    targetDescription: `Deleted promo code "${promo.code}"`,
    ipAddress: req.ip,
  });

  res.status(200).json(ApiResponse.success(null, 'Promo code deleted successfully'));
});
