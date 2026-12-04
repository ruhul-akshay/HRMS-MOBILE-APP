import mongoose from 'mongoose';

const promoCodeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    discountType: {
      type: String,
      enum: ['percent', 'flat'],
      default: 'percent',
    },
    discountValue: {
      type: Number,
      required: true,
      min: 1,
    },
    maxDiscountAmount: {
      type: Number,
      default: null, // optional cap for percentage discounts
    },
    minPurchaseAmount: {
      type: Number,
      default: 0,
    },
    applicableBillingCycles: {
      type: [String],
      enum: ['monthly', 'yearly', 'all'],
      default: ['all'],
    },
    applicablePricingTypes: {
      type: [String],
      enum: ['flat', 'per_user', 'all'],
      default: ['all'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    usageCount: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

// Pre-save ensure uppercase
promoCodeSchema.pre('save', function (next) {
  if (this.isModified('code')) {
    this.code = this.code.toUpperCase().replace(/\s+/g, '');
  }
  next();
});

export default mongoose.model('PromoCode', promoCodeSchema);
