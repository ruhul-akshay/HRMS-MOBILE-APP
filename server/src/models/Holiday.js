import mongoose from 'mongoose';

const holidaySchema = new mongoose.Schema({
  name: { type: String, required: true },
  date: { type: Date, required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  type: { type: String, enum: ['national', 'optional', 'company'], default: 'national' },
  description: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

holidaySchema.index({ date: 1, companyId: 1 }, { unique: true });

export default mongoose.model('Holiday', holidaySchema);
