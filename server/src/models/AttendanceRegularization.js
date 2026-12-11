import mongoose from 'mongoose';

const regularizationSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  date:             { type: Date, required: true },
  originalStatus:   String,
  originalCheckIn:  String,
  originalCheckOut: String,
  requestedCheckIn: String,
  requestedCheckOut: String,
  requestedStatus: { type: String, enum: ['present', 'half_day', 'wfh', 'late'], default: 'present' },
  reason:   { type: String, required: true },
  workType: { type: String, enum: ['office', 'wfh', 'remote', 'client_visit', 'on_duty'], default: 'office' },
  attachment: String,
  status: {
    type: String,
    enum: ['pending', 'pending_manager', 'pending_hr', 'approved', 'rejected'],
    default: 'pending_manager',
  },
  approvalStage: { type: String, enum: ['manager', 'hr', 'completed'], default: 'manager' },
  managerApproval: {
    status:         { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedByName: String,
    approvedAt:     Date,
    remarks:        String,
  },
  hrApproval: {
    status:         { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedByName: String,
    approvedAt:     Date,
    remarks:        String,
  },
  approvedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  adminRemarks:  String,
  attendanceId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Attendance' },
}, { timestamps: true });

regularizationSchema.index({ user: 1, date: 1 });
regularizationSchema.index({ companyId: 1, status: 1 });

export default mongoose.model('AttendanceRegularization', regularizationSchema);
