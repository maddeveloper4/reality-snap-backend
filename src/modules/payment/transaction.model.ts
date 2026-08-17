import { Schema, model, Document, Types } from 'mongoose';

export interface ITransactionDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  amount: number;
  currency: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  status: 'pending' | 'success' | 'failed';
  purpose: 'subscription' | 'listing_upgrade' | 'lead_purchase';
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransactionDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
    purpose: { type: String, enum: ['subscription', 'listing_upgrade', 'lead_purchase'], required: true },
  },
  { timestamps: true }
);

export const Transaction = model<ITransactionDocument>('Transaction', transactionSchema);
