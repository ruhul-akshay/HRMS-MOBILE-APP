import mongoose from 'mongoose';
import { BILLING_MODELS } from '../config/constants.js';

const planSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  billingModel: {
    type: String,
    enum: Object.values(BILLING_MODELS),
    default: BILLING_MODELS.MONTHLY
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  monthlyPrice: {
    type: Number,
    default: 0
  },
  yearlyPrice: {
    type: Number,
    default: 0
  },
  yearlyDiscountPercent: {
    type: Number,
    default: 20
  },
  currency: {
    type: String,
    default: 'INR'
  },
  billingCycle: {
    type: String,
    enum: ['monthly', 'yearly', 'one_time', 'lifetime', 'free', 'trial'],
    default: 'monthly'
  },
  maxEmployees: {
    type: Number,
    default: 10,
    min: 0 // 0 means custom / dynamically based on per user seats
  },
  trialDays: {
    type: Number,
    default: 0
  },
  description: {
    type: String,
    default: ''
  },
  badge: {
    type: String,
    default: ''
  },
  highlight: {
    type: String,
    default: ''
  },
  features: {
    payroll: { type: Boolean, default: true },
    documents: { type: Boolean, default: true },
    recruitment: { type: Boolean, default: false },
    performance: { type: Boolean, default: false },
    training: { type: Boolean, default: false },
    expenseManagement: { type: Boolean, default: false },
    geoFencing: { type: Boolean, default: false },
    biometricSync: { type: Boolean, default: false },
    customReports: { type: Boolean, default: false },
    apiAccess: { type: Boolean, default: false }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isCustom: {
    type: Boolean,
    default: false
  },
  sortOrder: {
    type: Number,
    default: 0
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

// Pre-save to set code slug if not provided
planSchema.pre('save', function (next) {
  if (this.isModified('name') && !this.code) {
    this.code = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
  }
  next();
});

export default mongoose.model('Plan', planSchema);
