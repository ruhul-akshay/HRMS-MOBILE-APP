import User from '../models/User.js';
import PasswordReset from '../models/PasswordReset.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { EmailService } from '../services/email.service.js';

// POST /api/v1/password-reset/request
export const requestPasswordReset = asyncHandler(async (req, res, next) => {
  const { email } = req.body;
  if (!email) return next(new ApiError(400, 'Email address is required'));

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  // Always respond 200 — prevents email enumeration
  if (!user) {
    return res.json(ApiResponse.success(null, 'If an account exists with that email, a reset link has been sent.'));
  }

  const rawToken = await PasswordReset.createToken(user._id);
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}`;

  await EmailService.sendPasswordReset({
    to:             user.email,
    name:           `${user.firstName} ${user.lastName}`,
    resetUrl,
    expiryMinutes:  60,
  });

  res.json(ApiResponse.success(null, 'If an account exists with that email, a reset link has been sent.'));
});

// POST /api/v1/password-reset/reset
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) return next(new ApiError(400, 'Token and new password are required'));
  if (newPassword.length < 8) return next(new ApiError(400, 'Password must be at least 8 characters long'));

  const record = await PasswordReset.verify(token);
  if (!record) return next(new ApiError(400, 'This reset link is invalid or has expired. Please request a new one.'));

  const user = await User.findById(record.user);
  if (!user) return next(new ApiError(404, 'Associated user account not found'));

  user.password = newPassword;
  user.refreshToken = undefined; // Invalidate all active sessions
  await user.save();

  record.used = true;
  await record.save();

  res.json(ApiResponse.success(null, 'Password reset successfully. Please log in with your new password.'));
});
