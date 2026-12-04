import mongoose from 'mongoose';

const stageActionSchema = new mongoose.Schema({
  stageOrder: { type: Number, required: true },
  stageName: { type: String, required: true },
  approverType: { type: String, required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedRole: { type: String },
  action: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'returned', 'skipped'],
    default: 'pending',
  },
  actionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actionByName: { type: String },
  actionAt: { type: Date },
  remarks: { type: String },
  dueAt: { type: Date },
}, { _id: true });

const approvalHistorySchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actorName: { type: String },
  action: { type: String, required: true }, // 'SUBMITTED', 'APPROVED', 'REJECTED', 'RETURNED', 'ESCALATED'
  stageOrder: { type: Number },
  stageName: { type: String },
  remarks: { type: String },
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const approvalRequestSchema = new mongoose.Schema({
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
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  entityModel: {
    type: String,
    required: true,
  },
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  workflow: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ApprovalWorkflow',
  },
  currentStageOrder: {
    type: Number,
    default: 1,
  },
  currentStageName: {
    type: String,
    default: 'Stage 1',
  },
  currentAssignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  currentAssignedRole: {
    type: String,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'returned', 'cancelled'],
    default: 'pending',
  },
  stages: [stageActionSchema],
  history: [approvalHistorySchema],
  summary: {
    title: { type: String },
    amount: { type: Number },
    startDate: { type: Date },
    endDate: { type: Date },
    reason: { type: String },
  },
  completedAt: { type: Date },
}, { timestamps: true });

approvalRequestSchema.index({ companyId: 1, status: 1, currentAssignedTo: 1 });
approvalRequestSchema.index({ companyId: 1, requester: 1 });
approvalRequestSchema.index({ entityId: 1, entityModel: 1 });

export default mongoose.model('ApprovalRequest', approvalRequestSchema);
