import mongoose from 'mongoose';

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    maintenance: { type: Boolean, default: false },
    newRegistrations: { type: Boolean, default: true },
    emailNotifications: { type: Boolean, default: true },
    auditLog: { type: Boolean, default: true },
    twoFactor: { type: Boolean, default: false },
    autoBackup: { type: Boolean, default: true },
    platformName: { type: String, default: 'Akshay HRMS Suite' },
    supportEmail: { type: String, default: 'support@akshay.com' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('PlatformSetting', platformSettingSchema);
