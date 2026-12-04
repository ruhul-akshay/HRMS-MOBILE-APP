import mongoose from 'mongoose';
import crypto from 'crypto';

const passwordResetSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hashedToken: { type: String, required: true },
  expiresAt:   { type: Date, required: true },
  used:        { type: Boolean, default: false },
}, { timestamps: true });

passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index auto-deletes

passwordResetSchema.statics.createToken = async function (userId) {
  await this.deleteMany({ user: userId });
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await this.create({ user: userId, hashedToken, expiresAt });
  return rawToken;
};

passwordResetSchema.statics.verify = async function (rawToken) {
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  return this.findOne({ hashedToken, used: false, expiresAt: { $gt: new Date() } });
};

export default mongoose.model('PasswordReset', passwordResetSchema);
