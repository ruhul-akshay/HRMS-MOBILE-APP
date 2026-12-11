import express from 'express';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { getFeatures, getFeatureState, toggleFeature, seedFeatures } from '../controllers/feature.controller.js';

const router = express.Router();

router.use(protect, requireTenant);
router.get('/',              getFeatures);
router.get('/:featureKey',   getFeatureState);
router.patch('/:featureKey/toggle', authorize('super_admin', 'admin', 'hr'), toggleFeature);
router.post('/seed',         authorize('super_admin'), seedFeatures);

export default router;
