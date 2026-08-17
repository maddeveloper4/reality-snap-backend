import { Schema, model, Document, Types } from 'mongoose';

export type PlanTier = 'silver' | 'gold' | 'platinum';
export type BillingCycle = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled';

export interface ISubscriptionDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  plan: PlanTier;
  billingCycle: BillingCycle;
  status: SubscriptionStatus;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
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
    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
  },
  { timestamps: true }
);

export const Subscription = model<ISubscriptionDocument>('Subscription', subscriptionSchema);
