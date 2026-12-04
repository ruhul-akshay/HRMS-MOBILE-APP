import mongoose from 'mongoose';

const designationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  department: { type: String, trim: true, default: 'General' },
  level: {
    type: String,
    enum: ['Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Executive', 'Other'],
    default: 'Mid',
  },
  applicableRoles: [{
    type: String,
    enum: ['employee', 'manager', 'hr', 'admin'],
    default: ['employee'],
  }],
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

designationSchema.index({ title: 1, companyId: 1 }, { unique: true });

export default mongoose.model('Designation', designationSchema);
