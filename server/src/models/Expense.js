import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  title:       { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['travel', 'accommodation', 'meals', 'communication', 'office_supplies', 'training', 'medical', 'other'],
    required: true,
  },
  amount:      { type: Number, required: true, min: 0 },
  currency:    { type: String, default: 'INR' },
  expenseDate: { type: Date, required: true },
  description: { type: String, required: true },
  receipts:    [{ name: String, url: String, fileType: String, size: Number }],
  projectCode: String,
  status: {
    type: String,
    enum: ['draft', 'submitted', 'pending_manager', 'pending_hr', 'approved', 'rejected', 'paid'],
    default: 'pending_manager',
  },
  approvalStage: { type: String, enum: ['manager', 'hr', 'finance', 'completed'], default: 'manager' },
  managerApproval: {
    status:          { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedByName:  String,
    approvedAt:      Date,
    remarks:         String,
  },
  hrApproval: {
    status:          { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    approvedBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedByName:  String,
    approvedAt:      Date,
    remarks:         String,
  },
  approvedAmount: { type: Number, default: 0 },
  paymentDate:    Date,
  paymentMode:    String,
  payrollMonth:   String,
  approvedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  adminRemarks:   String,
}, { timestamps: true });

expenseSchema.index({ user: 1, companyId: 1, status: 1 });
expenseSchema.index({ companyId: 1, status: 1, createdAt: -1 });

export default mongoose.model('Expense', expenseSchema);
