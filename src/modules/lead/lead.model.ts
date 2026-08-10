import { Schema, model, Document, Types } from 'mongoose';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'closed' | 'rejected';

export interface ILeadDocument extends Document<Types.ObjectId> {
  property?: Types.ObjectId;
  project?: Types.ObjectId;
  buyer?: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  message?: string;
  status: LeadStatus;
  assignedTo?: Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILeadDocument>(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', sparse: true, index: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', sparse: true, index: true },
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
  },
  { timestamps: true }
);

leadSchema.index({ createdAt: -1 });

export const Lead = model<ILeadDocument>('Lead', leadSchema);
