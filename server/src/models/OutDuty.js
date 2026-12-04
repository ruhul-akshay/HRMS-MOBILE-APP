import mongoose from 'mongoose';

const outDutySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  dutyType: {
    type: String,
    enum: ['client_visit', 'business_travel', 'conference', 'field_work', 'training', 'other'],
    default: 'client_visit',
    required: true
  },
  clientName: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  startTime: { type: String, default: '09:30 AM' },
  endTime: { type: String, default: '06:30 PM' },
  totalDays: { type: Number, default: 1 },
  purpose: { type: String, required: true },
  transportMode: { type: String, default: 'Company Cab / Taxi' },
  estimatedExpense: { type: Number, default: 0 },
  accompanyingColleagues: { type: String, default: '' },
  attachment: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'pending_manager', 'pending_hr', 'approved', 'rejected'],
    default: 'pending_manager'
  },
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

export default mongoose.model('OutDuty', outDutySchema);
