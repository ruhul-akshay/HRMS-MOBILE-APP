import express from 'express';
import { register, login, logout, refreshToken, getMe, changePassword } from '../controllers/auth.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema, changePasswordSchema, refreshTokenSchema } from '../validators/auth.validator.js';

const router = express.Router();

router.post('/register', protect, authorize('admin'), validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/logout', protect, logout);
router.post('/refresh-token', validate(refreshTokenSchema), refreshToken);
router.post('/refresh', validate(refreshTokenSchema), refreshToken);
router.get('/me', protect, getMe);
router.put('/change-password', protect, validate(changePasswordSchema), changePassword);

export default router;
