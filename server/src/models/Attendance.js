import mongoose from 'mongoose';
import { ATTENDANCE_STATUS, WORK_MODES } from '../config/constants.js';

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  date: { type: Date, required: true },
  checkIn: Date,
  checkOut: Date,
  status: { type: String, enum: Object.values(ATTENDANCE_STATUS), default: ATTENDANCE_STATUS.PRESENT },
  workMode: { type: String, enum: Object.values(WORK_MODES), default: WORK_MODES.OFFICE },
  workHours: { type: Number, default: 0 },
  location: {
    latitude: Number,
    longitude: Number,
    address: String,
    distanceMeters: Number,
    isWithinRadius: Boolean,
    targetType: { type: String, enum: ['office', 'home', 'unrestricted'], default: 'office' },
    targetAddress: String,
    targetRadius: Number,
  },
  scheduleContext: {
    assignedMode: String,
    effectiveMode: String,
    isScheduledOfficeDay: Boolean,
    scheduledOfficeDays: [String],
    todayDayName: String,
  },
  checkOutLocation: {
    latitude: Number,
    longitude: Number,
    address: String,
    distanceMeters: Number,
    isWithinRadius: Boolean,
  },
  selfieImage: String,
  checkOutSelfieImage: String,
  isRegularized: { type: Boolean, default: false },
  regularizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'AttendanceRegularization' },
  notes: String
}, { timestamps: true });

attendanceSchema.index({ user: 1, date: 1, companyId: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
