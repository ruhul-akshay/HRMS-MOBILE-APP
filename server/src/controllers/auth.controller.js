import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import jwt from 'jsonwebtoken';

import { resolveTenantId } from '../middleware/auth.js';

export const register = asyncHandler(async (req, res) => {
  const companyId = resolveTenantId(req);
  const count = await User.countDocuments({ companyId });
  const employeeId = `EMP-${(count + 1).toString().padStart(4, '0')}`;
  const user = await User.create({ ...req.body, companyId, employeeId });
  const userData = user.toObject();
  delete userData.password;
  res.status(201).json(ApiResponse.success(userData, 'User registered successfully', 201));
});

export const login = asyncHandler(async (req, res, next) => {
  const identifier = (req.body.email || req.body.username || '').trim();
  const { password } = req.body;
  if (!identifier || !password) {
    return next(new ApiError(400, 'Please provide email/username and password'));
  }

  const user = await User.findOne({
    $or: [
      { email: { $regex: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
      { employeeId: { $regex: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
    ]
  }).select('+password +refreshToken');

  if (!user) return next(new ApiError(401, 'Invalid credentials'));
  if (user.isActive === false) return next(new ApiError(403, 'Your account is inactive. Please contact your administrator.'));
  
  const isMatch = await user.matchPassword(password);
  if (!isMatch) return next(new ApiError(401, 'Invalid credentials'));
  
  const accessToken = user.getSignedJwtToken();
  const refreshToken = user.getRefreshToken();
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });
  
  const userData = user.toObject();
  delete userData.password;
  delete userData.refreshToken;

  await AuditLog.log({
    companyId: user.companyId || null,
    actor: user._id,
    actorName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
    actorRole: user.role,
    action: 'USER_LOGIN',
    module: 'auth',
    targetDescription: `${user.email} signed in (${user.role})`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(200).json(ApiResponse.success({ user: userData, accessToken, refreshToken }, 'Login successful'));
});

export const logout = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  user.refreshToken = undefined;
  await user.save({ validateBeforeSave: false });
  res.status(200).json(ApiResponse.success(null, 'Logged out successfully'));
});

export const refreshToken = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken) {
      return next(new ApiError(401, 'Invalid refresh token'));
    }
    const newAccessToken = user.getSignedJwtToken();
    const newRefreshToken = user.getRefreshToken();
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });
    res.status(200).json(ApiResponse.success({ accessToken: newAccessToken, refreshToken: newRefreshToken }, 'Token refreshed'));
  } catch (error) {
    return next(new ApiError(401, 'Invalid refresh token'));
  }
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate('department')
    .populate('reportingManager', 'firstName lastName designation email phone');
  res.status(200).json(ApiResponse.success(user));
});

export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    return next(new ApiError(401, 'Incorrect current password'));
  }
  user.password = newPassword;
  await user.save();

  await AuditLog.log({
    companyId: user.companyId || null,
    actor: user._id,
    actorName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
    actorRole: user.role,
    action: 'PASSWORD_CHANGED',
    module: 'auth',
    targetDescription: `Password updated for ${user.email}`,
    ipAddress: req.ip || '',
  }).catch(() => {});

  res.status(200).json(ApiResponse.success(null, 'Password changed successfully'));
});
