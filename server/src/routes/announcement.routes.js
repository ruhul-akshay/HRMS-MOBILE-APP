import express from 'express';
import { getAllAnnouncements, getAnnouncementById, createAnnouncement, updateAnnouncement, deleteAnnouncement } from '../controllers/announcement.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getAllAnnouncements)
  .post(authorize('admin', 'hr'), createAnnouncement);

router.route('/:id')
  .get(getAnnouncementById)
  .put(authorize('admin', 'hr'), updateAnnouncement)
  .delete(authorize('admin', 'hr'), deleteAnnouncement);

export default router;
