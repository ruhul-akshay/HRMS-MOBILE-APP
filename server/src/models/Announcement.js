import mongoose from 'mongoose';
import { ROLES } from '../config/constants.js';

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  targetRoles: [{ type: String, enum: Object.values(ROLES) }],
  isActive: { type: Boolean, default: true },
  expiresAt: Date
}, { timestamps: true });

export default mongoose.model('Announcement', announcementSchema);
