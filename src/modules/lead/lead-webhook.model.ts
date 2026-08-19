import { Schema, model, Document, Types } from 'mongoose';

export type LeadWebhookEvent = 'lead.created' | 'lead.status_updated' | 'lead.purchased';
export type CRMProvider = 'hubspot' | 'salesforce' | 'zapier' | 'zoho' | 'custom';

export interface ILeadWebhookDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  targetUrl: string;
  secretKey: string;
  events: LeadWebhookEvent[];
  provider: CRMProvider;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const leadWebhookSchema = new Schema<ILeadWebhookDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetUrl: { type: String, required: true, trim: true },
    secretKey: { type: String, required: true, trim: true },
    events: [
      {
        type: String,
        enum: ['lead.created', 'lead.status_updated', 'lead.purchased'],
        default: 'lead.created',
      },
    ],
    provider: {
      type: String,
      enum: ['hubspot', 'salesforce', 'zapier', 'zoho', 'custom'],
      default: 'custom',
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const LeadWebhook = model<ILeadWebhookDocument>('LeadWebhook', leadWebhookSchema);
