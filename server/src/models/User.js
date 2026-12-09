import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ROLES } from '../config/constants.js';

const userSchema = new mongoose.Schema({
  employeeId: { type: String, unique: true, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, unique: true, required: true, lowercase: true },
  password: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: Object.values(ROLES), default: ROLES.EMPLOYEE },
  permissions: { type: mongoose.Schema.Types.Mixed, default: null },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  designation: String,
  reportingManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reportingManagerName: String,
  employmentType: { type: String, default: 'Full Time' },
  workLocation: { type: String, default: 'Bangalore, India' },
  grade: { type: String, default: 'G5' },
  experience: { type: String, default: '3.2 Years' },
  annualSalary: { type: Number, default: 850000 },
  employeeStatus: { type: String, enum: ['Active', 'On Leave', 'Inactive'], default: 'Active' },
  dateOfJoining: Date,
  dateOfBirth: Date,
  gender: { type: String, enum: ['male', 'female', 'other'] },
  bloodGroup: { type: String, default: 'O+ Positive' },
  maritalStatus: { type: String, default: 'Single' },
  nationality: { type: String, default: 'Indian' },
  panNumber: { type: String, default: '' },
  aadhaarNumber: { type: String, default: '' },
  uanNumber: { type: String, default: '' },
  esiNumber: { type: String, default: '' },
  shiftTiming: { type: String, default: 'General (09:30 AM - 06:30 PM)' },
  workMode: { type: String, default: 'office' },
  workLocationPolicy: {
    type: { type: String, enum: ['office', 'remote', 'hybrid'], default: 'office' },
    officeBranch: { type: String, default: 'Headquarters' },
    officeAddress: { type: String, default: '' },
    officeCoordinates: {
      latitude: { type: Number, default: 12.9716 },
      longitude: { type: Number, default: 77.5946 },
    },
    remoteCoordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    remoteAddress: { type: String, default: '' },
    hybridMandatoryDays: { type: [String], default: [] },
    hybridFrequency: {
      count: { type: Number, default: 2 },
      period: { type: String, default: 'week' },
    },
    hybridNotes: { type: String, default: 'Remaining days are remote working days' },
  },
  homeLocation: {
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    address: { type: String, default: '' },
    radiusMeters: { type: Number, default: 200 },
    isApproved: { type: Boolean, default: false },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    requestedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  hybridSchedule: {
    officeDays: { type: [String], default: ['Monday', 'Wednesday'] },
    minOfficeDaysPerWeek: { type: Number, default: 2 },
  },
  avatar: String,
  address: {
    street: String, city: String, state: String, country: String, zipCode: String
  },
  emergencyContact: {
    name: String, relationship: String, phone: String
  },
  bankDetails: {
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    ifscCode: { type: String, default: '' },
    accountHolderName: { type: String, default: '' },
    branchName: { type: String, default: '' }
  },
  salary: {
    basic: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    transport: { type: Number, default: 0 },
    medical: { type: Number, default: 0 },
    special: { type: Number, default: 0 }
  },
  isActive: { type: Boolean, default: true },
  refreshToken: { type: String, select: false }
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.getSignedJwtToken = function() {
  return jwt.sign(
    { id: this._id, role: this.role, companyId: this.companyId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '1d' }
  );
};

userSchema.methods.getRefreshToken = function() {
  return jwt.sign({ id: this._id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d'
  });
};

userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

export default mongoose.model('User', userSchema);
