import Notification from '../models/Notification.js';
import User from '../models/User.js';
import EmailService from './email.service.js';
import { isFeatureEnabled } from '../middleware/featureToggle.js';

export const NotificationService = {
  /**
   * Unified notification dispatcher across in-app and email channels
   */
  async notify({
    recipientId,
    companyId,
    senderId = null,
    title,
    message,
    type = 'system_alert',
    relatedModel = null,
    relatedId = null,
    sendEmail = true,
    emailData = null,
  }) {
    if (!recipientId) return null;

    // Deduplication check: check if an identical unread notification was created in last 5 minutes
    try {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const duplicate = await Notification.findOne({
        recipient: recipientId,
        title,
        isRead: false,
        createdAt: { $gte: fiveMinutesAgo },
      });
      if (duplicate) {
        return duplicate; // Avoid spamming duplicate alerts
      }
    } catch (_) {}

    // 1. Create In-App Notification
    let notification = null;
    try {
      notification = await Notification.create({
        recipient: recipientId,
        companyId,
        sender: senderId,
        title,
        message,
        type,
        relatedModel,
        relatedId,
      });
    } catch (err) {
      console.error('[NotificationService] In-app create error:', err.message);
    }

    // 2. Dispatch Email (if enabled)
    if (sendEmail) {
      try {
        const emailAllowed = await isFeatureEnabled(companyId, 'notifications.email');
        if (emailAllowed) {
          const recipient = await User.findById(recipientId).select('email firstName lastName');
          if (recipient?.email) {
            await EmailService.sendGeneral({
              to: recipient.email,
              subject: title,
              content: `
                <h3>${title}</h3>
                <p>Hi <strong>${recipient.firstName || 'there'}</strong>,</p>
                <p>${message}</p>
              `,
            });
          }
        }
      } catch (err) {
        console.warn('[NotificationService] Email delivery error:', err.message);
      }
    }

    return notification;
  },
};

export default NotificationService;
