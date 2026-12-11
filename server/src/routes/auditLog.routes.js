import express from 'express';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { getAuditLogs, getAuditModules } from '../controllers/auditLog.controller.js';

const router = express.Router();

router.use(protect, requireTenant);
router.use(authorize('super_admin', 'admin', 'hr'));

router.get('/',       getAuditLogs);
router.get('/modules', getAuditModules);

export default router;
