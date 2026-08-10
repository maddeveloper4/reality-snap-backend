import { Schema, model, Document, Types } from 'mongoose';

export type NewsletterStatus = 'subscribed' | 'unsubscribed';

export interface INewsletterSubscriptionDocument extends Document<Types.ObjectId> {
  email: string;
  status: NewsletterStatus;
  preferences: string[];
  subscribedAt: Date;
  unsubscribedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const newsletterSubscriptionSchema = new Schema<INewsletterSubscriptionDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['subscribed', 'unsubscribed'],
      default: 'subscribed',
      index: true,
    },
    preferences: [{ type: String, trim: true }],
    subscribedAt: { type: Date, default: Date.now },
    unsubscribedAt: { type: Date },
  },
  { timestamps: true }
);

export const NewsletterSubscription = model<INewsletterSubscriptionDocument>(
  'NewsletterSubscription',
  newsletterSubscriptionSchema
);
