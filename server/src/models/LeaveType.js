import mongoose from 'mongoose';

const leaveTypeSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    annualQuota: {
      type: Number,
      required: true,
      default: 12,
      min: 0,
    },
    isPaid: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    carryForwardAllowed: {
      type: Boolean,
      default: false,
    },
    maxCarryForwardDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    color: {
      type: String,
      default: '#4F46E5', // Indigo default
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

leaveTypeSchema.index({ companyId: 1, code: 1 }, { unique: true });

leaveTypeSchema.statics.seedDefaults = async function (companyId, userId) {
  if (!companyId) return;
  const existingCount = await this.countDocuments({ companyId });
  if (existingCount > 0) return;

  const defaults = [
    {
      name: 'Sick Leave',
      code: 'sick',
      description: 'Paid time off for recovery from illness, medical appointments, or personal health care.',
      annualQuota: 12,
      isPaid: true,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      color: '#EF4444', // Red
    },
    {
      name: 'Casual Leave',
      code: 'casual',
      description: 'Leave taken for personal errands, family obligations, or unexpected short events.',
      annualQuota: 12,
      isPaid: true,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      color: '#3B82F6', // Blue
    },
    {
      name: 'Paid Time Off / Earned Leave',
      code: 'earned',
      description: 'Accrued annual vacation leave for leisure, travel, and personal rejuvenation.',
      annualQuota: 15,
      isPaid: true,
      isActive: true,
      carryForwardAllowed: true,
      maxCarryForwardDays: 15,
      color: '#10B981', // Emerald
    },
    {
      name: 'Work From Home (WFH)',
      code: 'wfh',
      description: 'Remote working allowance for flexible off-site productivity.',
      annualQuota: 24,
      isPaid: true,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      color: '#8B5CF6', // Purple
    },
    {
      name: 'Unpaid / Loss of Pay (LOP)',
      code: 'unpaid',
      description: 'Unpaid leave when employee has exhausted all available paid quotas.',
      annualQuota: 365,
      isPaid: false,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      color: '#64748B', // Slate
    },
    {
      name: 'Maternity Leave',
      code: 'maternity',
      description: 'Statutory maternity leave for expecting and new mothers.',
      annualQuota: 180,
      isPaid: true,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      color: '#EC4899', // Pink
    },
    {
      name: 'Paternity Leave',
      code: 'paternity',
      description: 'Leave for new fathers to support spouse and bond with newborn child.',
      annualQuota: 15,
      isPaid: true,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      color: '#06B6D4', // Cyan
    },
  ];

  try {
    await this.insertMany(
      defaults.map((d) => ({
        ...d,
        companyId,
        createdBy: userId,
      })),
      { ordered: false }
    );
  } catch (err) {
    if (err?.code !== 11000) throw err;
  }
};

export default mongoose.model('LeaveType', leaveTypeSchema);
