import { Schema, model, Document, Types } from 'mongoose';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'closed' | 'rejected';

export interface ILeadDocument extends Document<Types.ObjectId> {
  property?: Types.ObjectId;
  project?: Types.ObjectId;
  agent?: Types.ObjectId;
  builder?: Types.ObjectId;
  vendor?: Types.ObjectId;
  buyer?: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  message?: string;
  status: LeadStatus;
  assignedTo?: Types.ObjectId;
  notes?: string;
  isMarketplaceEligible?: boolean;
  price?: number;
  isPurchased?: boolean;
  purchasedBy?: Types.ObjectId;
  city?: string;
  locality?: string;
  followupReminderSent?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILeadDocument>(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', sparse: true, index: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', sparse: true, index: true },
    agent: { type: Schema.Types.ObjectId, ref: 'Agent', sparse: true, index: true },
    builder: { type: Schema.Types.ObjectId, ref: 'Builder', sparse: true, index: true },
    vendor: { type: Schema.Types.ObjectId, ref: 'Vendor', sparse: true, index: true },
    buyer: { type: Schema.Types.ObjectId, ref: 'User', sparse: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    message: { type: String, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['new', 'contacted', 'qualified', 'closed', 'rejected'],
      default: 'new',
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', sparse: true, index: true },
    notes: { type: String, trim: true, maxlength: 3000 },
    isMarketplaceEligible: { type: Boolean, default: false, index: true },
    price: { type: Number, default: 0 },
    isPurchased: { type: Boolean, default: false, index: true },
    purchasedBy: { type: Schema.Types.ObjectId, ref: 'User', sparse: true, index: true },
    city: { type: String, trim: true, index: true },
    locality: { type: String, trim: true },
    followupReminderSent: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

leadSchema.index({ createdAt: -1 });

export const Lead = model<ILeadDocument>('Lead', leadSchema);
