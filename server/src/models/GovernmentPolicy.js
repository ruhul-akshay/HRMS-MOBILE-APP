import mongoose from 'mongoose';

const governmentPolicySchema = new mongoose.Schema(
  {
    policyCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    actName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'statutory_benefits',
        'labor_code',
        'leave_statutory',
        'prevention_harassment',
        'wfh_remote',
        'taxation',
        'minimum_wages',
      ],
      required: true,
    },
    jurisdiction: {
      type: String,
      default: 'Central (Government of India / Ministry of Labour)',
    },
    summary: {
      type: String,
      required: true,
    },
    fullGuidelines: [
      {
        type: String,
      },
    ],
    statutoryRules: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    mandatory: {
      type: Boolean,
      default: true,
    },
    liveStatus: {
      type: String,
      enum: ['active', 'revised', 'upcoming_amendment'],
      default: 'active',
    },
    sourceUrl: {
      type: String,
      default: 'https://labour.gov.in',
    },
    lastGovSync: {
      type: Date,
      default: Date.now,
    },
    companyOverrides: [
      {
        companyId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Company',
        },
        isEnabled: {
          type: Boolean,
          default: true,
        },
        complianceStatus: {
          type: String,
          enum: ['compliant', 'in_progress', 'exempted', 'audit_pending'],
          default: 'compliant',
        },
        customRate: String,
        adminNotes: String,
        acknowledgementRequired: {
          type: Boolean,
          default: false,
        },
        acknowledgedBy: [
          {
            userId: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'User',
            },
            acknowledgedAt: {
              type: Date,
              default: Date.now,
            },
          },
        ],
        updatedAt: {
          type: Date,
          default: Date.now,
        },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const GovernmentPolicy = mongoose.model('GovernmentPolicy', governmentPolicySchema);

export default GovernmentPolicy;
