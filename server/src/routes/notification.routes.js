import express from 'express';
import {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteNotification,
  clearAllNotifications,
  pushNotification,
  getSentNotificationHistory,
} from '../controllers/notification.controller.js';
import { protect, authorize, requireTenant } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, requireTenant);

router.get('/', getMyNotifications);
router.get('/unread-count', getUnreadCount);
router.get('/sent-history', authorize('admin', 'hr', 'super_admin'), getSentNotificationHistory);

router.post('/push', authorize('admin', 'hr', 'super_admin'), pushNotification);
router.post('/send', authorize('admin', 'hr', 'super_admin'), pushNotification);

router.put('/mark-all-read', markAllAsRead);
router.patch('/mark-all-read', markAllAsRead);
router.delete('/clear-all', clearAllNotifications);

router.put('/:id/read', markAsRead);
router.patch('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);

export default router;
