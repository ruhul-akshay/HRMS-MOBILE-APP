import mongoose from 'mongoose';

const attendanceRuleSchema = new mongoose.Schema({
  companyId:               { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, unique: true },
  workStartTime:           { type: String, default: '09:30' },
  workEndTime:             { type: String, default: '18:30' },
  lateGracePeriodMinutes:  { type: Number, default: 15 },
  halfDayHours:            { type: Number, default: 4.5 },
  fullDayHours:            { type: Number, default: 9 },
  weeklyOffs:              { type: [String], default: ['Saturday', 'Sunday'] },
  enableGeofencing:        { type: Boolean, default: false },
  geofenceRadius:          { type: Number, default: 100 },
  officeLocation: {
    lat:     Number,
    lng:     Number,
    address: String,
  },
  allowSelfCheckIn:        { type: Boolean, default: true },
  requireSelfie:           { type: Boolean, default: false },
  overtimeThresholdHours:  { type: Number, default: 9 },
  updatedBy:               { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.model('AttendanceRule', attendanceRuleSchema);
