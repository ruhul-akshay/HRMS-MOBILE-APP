import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  loanType: {
    type: String,
    enum: ['personal', 'medical', 'education', 'home_renovation', 'vehicle', 'emergency'],
    default: 'personal',
    required: true
  },
  amount: { type: Number, required: true, min: 1000 },
  tenureMonths: { type: Number, required: true, min: 1, max: 60 },
  interestRate: { type: Number, default: 6.5 },
  monthlyEmi: { type: Number, required: true },
  totalRepayment: { type: Number, required: true },
  reason: { type: String, required: true },
  disbursementAccount: { type: String, default: '' },
  guarantor: { type: String, default: '' },
  supportingDoc: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'pending_manager', 'pending_hr', 'approved', 'rejected', 'disbursed', 'closed'],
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
  deductionStartMonth: String
}, { timestamps: true });

export default mongoose.model('Loan', loanSchema);
