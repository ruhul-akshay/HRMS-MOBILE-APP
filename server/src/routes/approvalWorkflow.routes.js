import express from 'express';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import {
  getWorkflows,
  getWorkflowByType,
  upsertWorkflow,
  getApprovalQueue,
  getMyRequests,
  processDecision,
} from '../controllers/approvalWorkflow.controller.js';

const router = express.Router();
router.use(protect);
router.use(requireTenant);

// Workflow management (Admin / Super Admin only)
router.get('/workflows', authorize('super_admin', 'admin', 'hr'), getWorkflows);
router.get('/workflows/:requestType', authorize('super_admin', 'admin', 'hr'), getWorkflowByType);
router.post('/workflows', authorize('super_admin', 'admin'), upsertWorkflow);

// Approval queues & actions
router.get('/queue', getApprovalQueue);
router.get('/my-requests', getMyRequests);
router.post('/:id/decision', processDecision);

export default router;
