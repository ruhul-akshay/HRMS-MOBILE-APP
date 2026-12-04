import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  title: { type: String, required: true, trim: true },
  documentType: {
    type: String,
    enum: [
      'aadhaar',
      'pan',
      'passport',
      'offer_letter',
      'degree_certificate',
      'relieving_letter',
      'bank_passbook',
      'form16',
      'medical_fitness',
      'nda',
      'other'
    ],
    default: 'other'
  },
  category: {
    type: String,
    enum: ['company', 'personal', 'academic', 'tax_payroll', 'medical', 'other'],
    default: 'personal',
    required: true
  },
  fileUrl: { type: String, default: '' },
  fileType: { type: String, default: 'pdf' },
  fileSize: { type: String, default: '1.5 MB' },
  status: {
    type: String,
    enum: ['verified', 'pending', 'rejected'],
    default: 'pending'
  },
  isLocked: { type: Boolean, default: false },
  expiryDate: Date,
  description: { type: String, default: '' },
  verificationNotes: { type: String, default: '' },
  rejectionReason: { type: String, default: '' },
  verifiedAt: Date,
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('Document', documentSchema);
