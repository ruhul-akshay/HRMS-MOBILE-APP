import mongoose from 'mongoose';
import { PLAN_TYPES, COMPANY_STATUS, BILLING_MODELS, SUBSCRIPTION_STATUS } from '../config/constants.js';

const companySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  logo: String,
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  phone: String,
  website: String,
  contactPerson: {
    name: String,
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    designation: { type: String, default: 'Client Representative / Primary Admin' }
  },
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String
  },
  industry: String,
  size: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
    default: '1-10'
  },
  plan: {
    type: String,
    default: 'starter'
  },
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Plan'
  },
  billingModel: {
    type: String,
    enum: Object.values(BILLING_MODELS),
    default: BILLING_MODELS.MONTHLY
  },
  status: {
    type: String,
    enum: Object.values(COMPANY_STATUS),
    default: COMPANY_STATUS.TRIAL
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
    apiAccess: { type: Boolean, default: false },
    governmentCompliance: { type: Boolean, default: true }
  },
  settings: {
    workingDays: { type: [String], default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
    workingHours: {
      start: { type: String, default: '09:00' },
      end: { type: String, default: '18:00' }
    },
    timezone: { type: String, default: 'Asia/Kolkata' },
    currency: { type: String, default: 'INR' },
    dateFormat: { type: String, default: 'DD/MM/YYYY' },
    leaveYearStart: { type: String, default: '01-01' }
  },
  attendanceConfig: {
    simpleCheckInOut: { type: Boolean, default: true },
    liveImage: { type: Boolean, default: false },
    location: { type: Boolean, default: false },
    locationMatching: { type: Boolean, default: false },
    wfhRequiresHomeLocation: { type: Boolean, default: true },
    officeLocation: {
      latitude: { type: Number, default: 12.9716 },
      longitude: { type: Number, default: 77.5946 },
      address: { type: String, default: 'Headquarters Office, Bangalore' },
      radiusMeters: { type: Number, default: 200 }
    }
  },
  subscription: {
    planName: { type: String, default: 'Starter Plan' },
    billingModel: { type: String, default: 'monthly' },
    billingCycle: { type: String, default: 'monthly' },
    price: { type: Number, default: 0 },
    pricePerUser: { type: Number, default: 0 },
    maxEmployees: { type: Number, default: 10 },
    startDate: { type: Date, default: Date.now },
    endDate: Date,
    amountPaid: { type: Number, default: 0 },
    billingStatus: {
      type: String,
      enum: Object.values(SUBSCRIPTION_STATUS),
      default: SUBSCRIPTION_STATUS.ACTIVE
    },
    autoRenew: { type: Boolean, default: true },
    paymentMethod: { type: String, default: 'Bank Transfer / Card' }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Generate slug from name
companySchema.pre('save', function (next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
  }
  next();
});

export default mongoose.model('Company', companySchema);
