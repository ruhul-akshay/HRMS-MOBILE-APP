import express from 'express';
import { requestPasswordReset, resetPassword } from '../controllers/passwordReset.controller.js';

const router = express.Router();

// Public routes — no auth required
router.post('/request', requestPasswordReset);
router.post('/reset',   resetPassword);

export default router;
