import mongoose from 'mongoose';

const employmentTypeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  color: { type: String, default: '#4F46E5' },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

employmentTypeSchema.index({ title: 1, companyId: 1 }, { unique: true });

export default mongoose.model('EmploymentType', employmentTypeSchema);
