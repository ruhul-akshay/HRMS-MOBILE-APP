import express from 'express';
import { applyLeave, getMyLeaves, getAllLeaves, approveLeave, rejectLeave, cancelLeave, getLeaveBalance } from '../controllers/leave.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { applyLeaveSchema, approveRejectSchema, querySchema } from '../validators/leave.validator.js';

const router = express.Router();

router.use(protect, requireTenant);

router.post('/apply', validate(applyLeaveSchema), applyLeave);
router.post('/', validate(applyLeaveSchema), applyLeave);

// Support both /my-leaves (used by mobile client), /my, and /me
router.get('/my-leaves', validate(querySchema, 'query'), getMyLeaves);
router.get('/my', validate(querySchema, 'query'), getMyLeaves);
router.get('/me', validate(querySchema, 'query'), getMyLeaves);

router.get('/balance', getLeaveBalance);

router.get('/', authorize('admin', 'hr', 'manager', 'employee'), validate(querySchema, 'query'), getAllLeaves);
router.get('/all', authorize('admin', 'hr', 'manager', 'employee'), validate(querySchema, 'query'), getAllLeaves);

// Support both PUT and PATCH methods for approve, reject, and cancel
router.route('/:id/approve')
  .put(authorize('admin', 'hr', 'manager', 'employee'), validate(approveRejectSchema), approveLeave)
  .patch(authorize('admin', 'hr', 'manager', 'employee'), validate(approveRejectSchema), approveLeave);

router.route('/:id/reject')
  .put(authorize('admin', 'hr', 'manager', 'employee'), validate(approveRejectSchema), rejectLeave)
  .patch(authorize('admin', 'hr', 'manager', 'employee'), validate(approveRejectSchema), rejectLeave);

router.route('/:id/cancel')
  .put(cancelLeave)
  .patch(cancelLeave);

export default router;
