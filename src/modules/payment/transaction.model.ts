import { Schema, model, Document, Types } from 'mongoose';

export interface IGstBreakdown {
  baseAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  sacCode: string;
}

export interface ITransactionDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  amount: number;
  currency: string;
  gateway: 'razorpay' | 'stripe';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  stripePaymentIntentId?: string;
  status: 'pending' | 'success' | 'failed' | 'refunded';
  purpose: 'subscription' | 'listing_upgrade' | 'lead_purchase';
  invoiceNumber?: string;
  discountAmount?: number;
  couponCode?: string;
  gstBreakdown?: IGstBreakdown;
  metadata?: Record<string, any>;
  refundStatus?: 'none' | 'requested' | 'refunded' | 'rejected';
  refundReason?: string;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const gstBreakdownSchema = new Schema<IGstBreakdown>(
  {
    baseAmount: { type: Number, required: true },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    totalTax: { type: Number, required: true },
    sacCode: { type: String, default: '998314' },
  },
  { _id: false }
);

const transactionSchema = new Schema<ITransactionDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    gateway: { type: String, enum: ['razorpay', 'stripe'], default: 'razorpay' },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    stripePaymentIntentId: { type: String, index: true },
    status: { type: String, enum: ['pending', 'success', 'failed', 'refunded'], default: 'pending', index: true },
    purpose: { type: String, enum: ['subscription', 'listing_upgrade', 'lead_purchase'], required: true },
    invoiceNumber: { type: String, unique: true, sparse: true },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String },
    gstBreakdown: { type: gstBreakdownSchema },
    metadata: { type: Schema.Types.Mixed },
    refundStatus: { type: String, enum: ['none', 'requested', 'refunded', 'rejected'], default: 'none' },
    refundReason: { type: String },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

export const Transaction = model<ITransactionDocument>('Transaction', transactionSchema);
