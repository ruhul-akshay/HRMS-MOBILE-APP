import express from 'express';
import { getAllUsers, getUserById, createUser, updateUser, deleteUser, getMyProfile, updateMyProfile, getMyTeam, getMyTeamRequests, getHrSummary, getManagersSummary } from '../controllers/user.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createUserSchema, updateUserSchema, querySchema } from '../validators/user.validator.js';

const router = express.Router();

router.use(protect, requireTenant);

router.get('/profile', getMyProfile);
router.put('/profile', updateMyProfile);
router.get('/my-team', getMyTeam);
router.get('/my-team-requests', getMyTeamRequests);
router.get('/hr-summary', authorize('admin', 'super_admin', 'hr'), getHrSummary);
router.get('/managers-summary', authorize('admin', 'super_admin', 'hr', 'manager'), getManagersSummary);

router.route('/')
  .get(authorize('admin', 'hr', 'manager'), validate(querySchema, 'query'), getAllUsers)
  .post(authorize('admin', 'hr'), validate(createUserSchema), createUser);

router.route('/:id')
  .get(getUserById)
  .put(authorize('admin', 'hr'), validate(updateUserSchema), updateUser)
  .delete(authorize('admin', 'hr'), deleteUser);

export default router;
