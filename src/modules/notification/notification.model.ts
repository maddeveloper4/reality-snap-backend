import { Schema, model, Document, Types } from 'mongoose';

export type NotificationType = 'lead' | 'property_update' | 'auction' | 'system' | 'qa';

export interface INotificationDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotificationDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['lead', 'property_update', 'auction', 'system', 'qa'],
      default: 'system',
    },
    isRead: { type: Boolean, default: false, index: true },
    link: { type: String, trim: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

export const Notification = model<INotificationDocument>('Notification', notificationSchema);
