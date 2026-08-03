const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userType: {
      type: String,
      required: true,
      enum: ['agent', 'owner', 'vendor', 'builder'],
    },
    plan: {
      type: String,
      required: true,
      enum: ['free', 'silver', 'gold', 'platinum'],
    },
    features: {
      maxListings: Number,
      featuredListings: Number,
      monthlyLeads: Number,
      prioritySupport: Boolean,
      analyticsAccess: Boolean,
      verifiedBadge: Boolean,
    },
    price: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    billingCycle: { type: String, enum: ['monthly', 'quarterly', 'yearly'], default: 'monthly' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    autoRenew: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled', 'pending'],
      default: 'active',
    },
    paymentId: String,
    orderId: String,
    invoices: [
      {
        invoiceNumber: String,
        amount: Number,
        paidAt: Date,
        paymentMethod: String,
        transactionId: String,
        status: { type: String, enum: ['paid', 'pending', 'failed', 'refunded'] },
      },
    ],
  },
  { timestamps: true }
);

subscriptionSchema.index({ user: 1, status: 1 });
subscriptionSchema.index({ endDate: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
