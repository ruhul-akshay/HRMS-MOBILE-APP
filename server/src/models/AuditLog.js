import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  companyId:          { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  actor:              { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actorName:          String,
  actorRole:          String,
  action:             { type: String, required: true },
  module:             { type: String, required: true },
  targetId:           mongoose.Schema.Types.ObjectId,
  targetModel:        String,
  targetDescription:  String,
  previousState:      mongoose.Schema.Types.Mixed,
  newState:           mongoose.Schema.Types.Mixed,
  reason:             String,
  ipAddress:          String,
  userAgent:          String,
  success:            { type: Boolean, default: true },
  errorMessage:       String,
}, { timestamps: true });

auditLogSchema.index({ companyId: 1, createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ module: 1, action: 1 });

auditLogSchema.statics.log = async function (data) {
  try {
    await this.create(data);
  } catch (e) {
    console.error('[AuditLog] write error:', e.message);
  }
};

export default mongoose.model('AuditLog', auditLogSchema);
