import { Schema, model, Document, Types } from 'mongoose';

export type PlanTier = 'silver' | 'gold' | 'platinum';
export type BillingCycle = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled';

export interface ISubscriptionDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  plan: PlanTier;
  billingCycle: BillingCycle;
  status: SubscriptionStatus;
  gateway: 'razorpay' | 'stripe';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  stripePaymentIntentId?: string;
  autoRenew: boolean;
  appliedCoupon?: string;
  renewalReminderSentAt?: Date;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscriptionDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: String, enum: ['silver', 'gold', 'platinum'], required: true },
    billingCycle: { type: String, enum: ['monthly', 'yearly'], required: true },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
      index: true,
    },
    gateway: { type: String, enum: ['razorpay', 'stripe'], default: 'razorpay' },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    stripePaymentIntentId: { type: String },
    autoRenew: { type: Boolean, default: true },
    appliedCoupon: { type: String },
    renewalReminderSentAt: { type: Date },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
  },
  { timestamps: true }
);

export const Subscription = model<ISubscriptionDocument>('Subscription', subscriptionSchema);
