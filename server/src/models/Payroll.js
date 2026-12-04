import mongoose from 'mongoose';

const payrollSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  month: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  year: {
    type: Number,
    required: true
  },
  salary: {
    basic: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    transport: { type: Number, default: 0 },
    medical: { type: Number, default: 0 },
    special: { type: Number, default: 0 },
    otherAllowances: { type: Number, default: 0 }
  },
  deductions: {
    pf: { type: Number, default: 0 },
    esi: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    loanEmi: { type: Number, default: 0 },
    otherDeductions: { type: Number, default: 0 }
  },
  attendance: {
    workingDays: { type: Number, default: 0 },
    presentDays: { type: Number, default: 0 },
    leaveDays: { type: Number, default: 0 },
    lopDays: { type: Number, default: 0 }
  },
  grossSalary: { type: Number, default: 0 },
  totalDeductions: { type: Number, default: 0 },
  netPay: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['draft', 'published', 'paid'],
    default: 'draft'
  },
  paymentDate: Date,
  paymentMode: {
    type: String,
    enum: ['bank_transfer', 'cheque', 'cash'],
    default: 'bank_transfer'
  },
  remarks: String,
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

// Compound unique index per user per month per year
payrollSchema.index({ userId: 1, month: 1, year: 1, companyId: 1 }, { unique: true });

// Auto-calculate totals before save
payrollSchema.pre('save', function (next) {
  const s = this.salary;
  this.grossSalary = (s.basic || 0) + (s.hra || 0) + (s.transport || 0) + (s.medical || 0) + (s.special || 0) + (s.otherAllowances || 0);
  const d = this.deductions;
  this.totalDeductions = (d.pf || 0) + (d.esi || 0) + (d.tax || 0) + (d.loanEmi || 0) + (d.otherDeductions || 0);
  this.netPay = this.grossSalary - this.totalDeductions;
  next();
});

export default mongoose.model('Payroll', payrollSchema);
