import mongoose from 'mongoose';
import { LEAVE_TYPES, LEAVE_STATUS } from '../config/constants.js';

const leaveSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  leaveType: { type: String, required: true, trim: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  totalDays: { type: Number, required: true },
  isHalfDay: { type: Boolean, default: false },
  halfDayType: { type: String, enum: ['', 'first_half', 'second_half'], default: '' },
  reason: { type: String, required: true },
  workHandover: { type: String, default: '' },
  contactDuringLeave: { type: String, default: '' },
  attachment: { type: String, default: '' },
  attachments: [{
    name: String,
    url: String,
    fileType: String,
    size: Number,
  }],
  status: { type: String, enum: Object.values(LEAVE_STATUS), default: LEAVE_STATUS.PENDING_MANAGER },
  approvalStage: { type: String, enum: ['manager', 'hr', 'completed'], default: 'manager' },
  managerApproval: {
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedByName: String,
    approvedAt: Date,
    remarks: String
  },
  hrApproval: {
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedByName: String,
    approvedAt: Date,
    remarks: String
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  adminRemarks: String
}, { timestamps: true });

export default mongoose.model('Leave', leaveSchema);
