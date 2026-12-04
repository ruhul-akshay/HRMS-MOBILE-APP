import mongoose from 'mongoose';

const allowanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  category: {
    type: String,
    enum: ['travel_conveyance', 'food_meal', 'internet_mobile', 'medical_health', 'relocation', 'special_project', 'other'],
    default: 'travel_conveyance',
    required: true
  },
  amount: { type: Number, required: true, min: 1 },
  expenseDate: { type: Date, required: true },
  merchantName: { type: String, required: true, trim: true },
  invoiceNumber: { type: String, default: '' },
  description: { type: String, required: true },
  projectCode: { type: String, default: 'ASTPL-GENERAL' },
  payoutMode: { type: String, default: 'Direct Bank Credit with Monthly Payroll' },
  billReceipt: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'pending_manager', 'pending_hr', 'approved', 'rejected', 'settled'],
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
  adminRemarks: String,
  settledMonth: String
}, { timestamps: true });

export default mongoose.model('Allowance', allowanceSchema);
