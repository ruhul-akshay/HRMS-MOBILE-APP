import mongoose from 'mongoose';

const featureSchema = new mongoose.Schema({
  key:            { type: String, required: true, unique: true, lowercase: true, trim: true },
  name:           { type: String, required: true },
  description:    String,
  category: {
    type: String,
    enum: ['employee', 'attendance', 'leave', 'payroll', 'loans', 'recruitment',
           'performance', 'assets', 'reports', 'notifications', 'approvals',
           'integrations', 'system'],
    required: true,
  },
  parentKey:        { type: String, default: null },
  dependencies:     [{ type: String }],
  isGlobal:         { type: Boolean, default: false },
  defaultEnabled:   { type: Boolean, default: true },
  canBeDisabledBy:  [{ type: String, enum: ['super_admin', 'admin', 'hr'] }],
  isCritical:       { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model('Feature', featureSchema);
