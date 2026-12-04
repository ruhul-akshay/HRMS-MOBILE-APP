/**
 * Scheduler Service - requires: npm install node-cron
 * Set ENABLE_SCHEDULER=true in .env to activate scheduled jobs.
 */
let cron = null;
try {
  cron = await import('node-cron');
  cron = cron.default || cron;
} catch {
  console.warn('[Scheduler] node-cron not installed. Run: npm install node-cron');
}

import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Leave from '../models/Leave.js';
import { formatDate } from '../utils/helpers.js';

const log = (msg) => console.log(`[Scheduler ${new Date().toISOString()}] ${msg}`);

const jobs = [];

// ─── Job: Pending approval reminders (daily at 9am Mon–Fri) ───────────────────
const runPendingApprovalReminder = async () => {
  try {
    log('Running pending approval reminder job');
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000); // 48h old
    const pendingLeaves = await Leave.find({
      status: { $in: ['pending_manager', 'pending_hr'] },
      createdAt: { $lt: cutoff },
    }).populate('user', 'firstName lastName reportingManager companyId');

    let sent = 0;
    for (const leave of pendingLeaves) {
      const recipientId = leave.status === 'pending_manager'
        ? leave.user?.reportingManager
        : null; // TODO: notify HR team for pending_hr stage

      if (recipientId) {
        await Notification.create({
          recipient: recipientId,
          companyId: leave.companyId,
          title: 'Pending Leave Approval Reminder',
          message: `Reminder: ${leave.user?.firstName || 'Employee'}'s leave request (${leave.leaveType}, ${leave.totalDays} day${leave.totalDays !== 1 ? 's' : ''}) has been pending for over 48 hours.`,
          type: 'system_alert',
          relatedModel: 'Leave',
          relatedId: leave._id,
        });
        sent++;
      }
    }
    log(`Pending approval reminders sent: ${sent} of ${pendingLeaves.length} leaves`);
  } catch (e) {
    console.error('[Scheduler] pendingApprovalReminder error:', e.message);
  }
};

// ─── Job: Missing check-in reminder (daily at 10am Mon–Fri) ──────────────────
const runMissingCheckInReminder = async () => {
  try {
    log('Running missing check-in reminder job');
    const { default: Attendance } = await import('../models/Attendance.js');
    const todayDate = formatDate(new Date());
    const activeUsers = await User.find({
      isActive: true,
      role: { $in: ['employee', 'hr'] },
    }).select('_id companyId firstName');

    const checkedInSet = new Set(
      (await Attendance.find({ date: todayDate }).select('user')).map(a => a.user.toString())
    );

    let notified = 0;
    for (const user of activeUsers) {
      if (!checkedInSet.has(user._id.toString())) {
        await Notification.create({
          recipient: user._id,
          companyId: user.companyId,
          title: 'Missing Check-In',
          message: 'You have not checked in today. Please mark your attendance.',
          type: 'system_alert',
        });
        notified++;
      }
    }
    log(`Missing check-in reminders sent to ${notified} employees`);
  } catch (e) {
    console.error('[Scheduler] missingCheckInReminder error:', e.message);
  }
};

export const startScheduler = () => {
  const enabled = process.env.NODE_ENV === 'production' || process.env.ENABLE_SCHEDULER === 'true';
  if (!cron) {
    log('Skipped: node-cron not installed (run: npm install node-cron)');
    return;
  }
  if (!enabled) {
    log('Disabled. Set ENABLE_SCHEDULER=true to enable.');
    return;
  }

  jobs.push(cron.schedule('0 9 * * 1-5', runPendingApprovalReminder, { timezone: process.env.TZ || 'Asia/Kolkata' }));
  jobs.push(cron.schedule('0 10 * * 1-5', runMissingCheckInReminder,  { timezone: process.env.TZ || 'Asia/Kolkata' }));

  log(`Scheduler started (${jobs.length} jobs). Timezone: ${process.env.TZ || 'Asia/Kolkata'}`);
};

export const stopScheduler = () => {
  jobs.forEach(j => j.stop());
  log('Scheduler stopped');
};
