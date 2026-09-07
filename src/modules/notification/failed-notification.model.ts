import { Schema, model, Document, Types } from 'mongoose';

export type NotificationChannel = 'email' | 'sms' | 'push' | 'whatsapp';
export type NotificationDeliveryStatus = 'pending' | 'processing' | 'exhausted' | 'delivered';

export interface IFailedNotificationDocument extends Document<Types.ObjectId> {
  channel: NotificationChannel;
  recipient: string;
  payload: Record<string, any>;
  attempts: number;
  maxAttempts: number;
  nextRetryAt: Date;
  status: NotificationDeliveryStatus;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const failedNotificationSchema = new Schema<IFailedNotificationDocument>(
  {
    channel: {
      type: String,
      enum: ['email', 'sms', 'push', 'whatsapp'],
      required: true,
      index: true,
    },
    recipient: { type: String, required: true, trim: true },
    payload: { type: Schema.Types.Mixed, required: true },
    attempts: { type: Number, default: 0, min: 0 },
    maxAttempts: { type: Number, default: 3, min: 1 },
    nextRetryAt: { type: Date, default: Date.now, index: true },
    status: {
      type: String,
      enum: ['pending', 'processing', 'exhausted', 'delivered'],
      default: 'pending',
      index: true,
    },
    lastError: { type: String, trim: true },
  },
  { timestamps: true }
);

failedNotificationSchema.index({ status: 1, nextRetryAt: 1 });

export const FailedNotification = model<IFailedNotificationDocument>(
  'FailedNotification',
  failedNotificationSchema
);
