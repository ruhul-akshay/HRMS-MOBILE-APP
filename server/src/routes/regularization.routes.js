import express from 'express';
import { protect, authorize, requireTenant, managerOnly } from '../middleware/auth.js';
import { submitRegularization, getMyRegularizations, getAllRegularizations, updateRegularizationStatus } from '../controllers/regularization.controller.js';
import { requireFeature } from '../middleware/featureToggle.js';

const router = express.Router();
router.use(protect);
router.use(requireTenant);

router.post('/',              requireFeature('attendance.regularization'), submitRegularization);
router.get('/my',             getMyRegularizations);
router.get('/',               managerOnly, getAllRegularizations);
router.patch('/:id/status',   managerOnly, updateRegularizationStatus);

export default router;
