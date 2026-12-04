import mongoose from 'mongoose';

const leavePolicySchema = new mongoose.Schema({
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    unique: true,
  },
  carryForward: {
    enabled: { type: Boolean, default: true },
    maxTotalDays: { type: Number, default: 15 },
    eligibleTypes: {
      type: [String],
      default: ['earned'],
    },
    maxDaysPerType: {
      casual: { type: Number, default: 0 },
      sick: { type: Number, default: 0 },
      earned: { type: Number, default: 15 },
      wfh: { type: Number, default: 0 },
      unpaid: { type: Number, default: 0 },
      maternity: { type: Number, default: 0 },
      paternity: { type: Number, default: 0 },
    },
    expiryMonths: { type: Number, default: 12 }, // 0 = no expiry / valid whole year
    allowEncashment: { type: Boolean, default: false },
    maxEncashmentDays: { type: Number, default: 0 },
    encashmentRatePercent: { type: Number, default: 100 },
    autoRollover: { type: Boolean, default: false },
  },
  defaultAllocations: {
    casual: { type: Number, default: 12 },
    sick: { type: Number, default: 12 },
    earned: { type: Number, default: 15 },
    wfh: { type: Number, default: 24 },
    unpaid: { type: Number, default: 999 },
    maternity: { type: Number, default: 180 },
    paternity: { type: Number, default: 15 },
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, { timestamps: true });

leavePolicySchema.statics.getOrCreate = async function (companyId, updatedBy) {
  let policy = await this.findOne({ companyId });
  if (!policy) {
    policy = await this.create({ companyId, updatedBy });
  }
  return policy;
};

export default mongoose.model('LeavePolicy', leavePolicySchema);
