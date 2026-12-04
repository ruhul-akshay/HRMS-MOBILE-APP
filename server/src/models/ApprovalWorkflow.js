import mongoose from 'mongoose';

const approvalStageSchema = new mongoose.Schema({
  stageOrder: { type: Number, required: true },
  stageName: { type: String, required: true },
  approverType: {
    type: String,
    enum: ['reporting_manager', 'role', 'department_head', 'specific_user'],
    required: true,
    default: 'reporting_manager',
  },
  approverRole: {
    type: String,
    enum: ['super_admin', 'admin', 'hr', 'finance', 'manager'],
  },
  specificUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  isMandatory: { type: Boolean, default: true },
  slaHours: { type: Number, default: 48 }, // deadline for this stage
  allowSelfApproval: { type: Boolean, default: false },
  canReturnForCorrection: { type: Boolean, default: true },
}, { _id: true });

const approvalWorkflowSchema = new mongoose.Schema({
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
  },
  requestType: {
    type: String,
    required: true,
    enum: [
      'leave',
      'attendance_regularization',
      'expense',
      'loan',
      'out_duty',
      'shift_change',
      'wfh',
      'profile_update',
      'resignation',
      'asset_allocation',
    ],
  },
  name: { type: String, required: true },
  description: { type: String },
  isActive: { type: Boolean, default: true },
  stages: [approvalStageSchema],
  criteria: {
    minAmount: { type: Number },
    maxAmount: { type: Number },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

approvalWorkflowSchema.index({ companyId: 1, requestType: 1, isActive: 1 });

/**
 * Get or return default 2-stage workflow for a company and request type
 */
approvalWorkflowSchema.statics.getEffectiveWorkflow = async function (companyId, requestType) {
  let workflow = await this.findOne({ companyId, requestType, isActive: true });
  if (!workflow) {
    // Generate standard default flow: Stage 1 = Reporting Manager, Stage 2 = HR
    return {
      isDefault: true,
      requestType,
      stages: [
        {
          stageOrder: 1,
          stageName: 'Reporting Manager Review',
          approverType: 'reporting_manager',
          isMandatory: true,
          slaHours: 48,
        },
        {
          stageOrder: 2,
          stageName: 'HR Final Clearance',
          approverType: 'role',
          approverRole: 'hr',
          isMandatory: true,
          slaHours: 48,
        },
      ],
    };
  }
  return workflow;
};

export default mongoose.model('ApprovalWorkflow', approvalWorkflowSchema);
