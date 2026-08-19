import { Schema, model, Document, Types } from 'mongoose';

export type DigestFrequency = 'instant' | 'daily' | 'weekly' | 'muted';

export interface INotificationPreferencesDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  channels: {
    push: boolean;
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
  };
  categories: {
    leads: boolean;
    propertyAlerts: boolean;
    auctionUpdates: boolean;
    marketing: boolean;
  };
  frequency: DigestFrequency;
  createdAt: Date;
  updatedAt: Date;
}

const notificationPreferencesSchema = new Schema<INotificationPreferencesDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    channels: {
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: false },
    },
    categories: {
      leads: { type: Boolean, default: true },
      propertyAlerts: { type: Boolean, default: true },
      auctionUpdates: { type: Boolean, default: true },
      marketing: { type: Boolean, default: false },
    },
    frequency: {
      type: String,
      enum: ['instant', 'daily', 'weekly', 'muted'],
      default: 'instant',
    },
  },
  { timestamps: true }
);

export const NotificationPreferences = model<INotificationPreferencesDocument>(
  'NotificationPreferences',
  notificationPreferencesSchema
);
