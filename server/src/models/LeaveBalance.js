import mongoose from 'mongoose';

const leaveBalanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  year: { type: Number, required: true },
  balances: {
    casual:    { allocated: { type: Number, default: 12  }, used: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
    sick:      { allocated: { type: Number, default: 12  }, used: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
    earned:    { allocated: { type: Number, default: 15  }, used: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
    wfh:       { allocated: { type: Number, default: 24  }, used: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
    unpaid:    { allocated: { type: Number, default: 999 }, used: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
    maternity: { allocated: { type: Number, default: 180 }, used: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
    paternity: { allocated: { type: Number, default: 15  }, used: { type: Number, default: 0 }, pending: { type: Number, default: 0 } },
  },
  carryForward: { type: Number, default: 0 },
  carryForwardBreakdown: {
    type: Map,
    of: Number,
    default: {},
  },
  notes: { type: String, default: '' },
  lastUpdated: { type: Date, default: Date.now },
}, { timestamps: true, strict: false });

leaveBalanceSchema.index({ user: 1, year: 1, companyId: 1 }, { unique: true });

leaveBalanceSchema.statics.getOrCreate = async function (userId, companyId, year) {
  let balance = await this.findOne({ user: userId, companyId, year });
  if (!balance) {
    let initialBalances = undefined;
    try {
      const LeavePolicy = (await import('./LeavePolicy.js')).default;
      const policy = await LeavePolicy.findOne({ companyId });
      if (policy?.defaultAllocations) {
        initialBalances = {};
        for (const [key, val] of Object.entries(policy.defaultAllocations.toObject ? policy.defaultAllocations.toObject() : policy.defaultAllocations)) {
          initialBalances[key] = { allocated: Number(val) || 0, used: 0, pending: 0 };
        }
      }
    } catch {}

    balance = await this.create({
      user: userId,
      companyId,
      year,
      ...(initialBalances ? { balances: initialBalances } : {})
    });
  }
  return balance;
};

export default mongoose.model('LeaveBalance', leaveBalanceSchema);
