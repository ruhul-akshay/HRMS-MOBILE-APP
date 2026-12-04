import mongoose from 'mongoose';

const companyFeatureSchema = new mongoose.Schema({
  companyId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  featureKey:  { type: String, required: true, lowercase: true, trim: true },
  isEnabled:   { type: Boolean, default: true },
  enabledBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  disabledBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reason:      String,
  updatedAt:   { type: Date, default: Date.now },
}, { timestamps: true });

companyFeatureSchema.index({ companyId: 1, featureKey: 1 }, { unique: true });

export default mongoose.model('CompanyFeature', companyFeatureSchema);
