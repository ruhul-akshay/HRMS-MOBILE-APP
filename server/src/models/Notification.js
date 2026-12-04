import mongoose from 'mongoose';
import { NOTIFICATION_TYPES } from '../config/constants.js';

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: 'broadcast' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  targetAudience: { type: String, enum: ['all', 'department', 'individual', 'role', 'specific'], default: 'individual' },
  targetDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  isRead: { type: Boolean, default: false },
  relatedModel: String,
  relatedId: mongoose.Schema.Types.ObjectId
}, { timestamps: true });

export default mongoose.model('Notification', notificationSchema);
