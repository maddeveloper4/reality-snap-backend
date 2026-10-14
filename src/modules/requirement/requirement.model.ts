import { Schema, model, Document, Types } from 'mongoose';

export interface IRequirementDocument extends Document<Types.ObjectId> {
  user?: Types.ObjectId;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  purpose?: 'buy' | 'rent' | 'sell';
  propertyType: string;
  budgetMin?: number;
  budgetMax?: number;
  city: string;
  localities: string[];
  bedrooms?: number;
  bathrooms?: number;
  description?: string;
  status: 'open' | 'fulfilled' | 'closed';
  pitchCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const requirementSchema = new Schema<IRequirementDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: false, index: true },
    guestName: { type: String, trim: true },
    guestEmail: { type: String, trim: true },
    guestPhone: { type: String, trim: true },
    purpose: {
      type: String,
      enum: ['buy', 'rent', 'sell'],
      default: 'buy',
      index: true,
    },
    propertyType: { type: String, required: true, trim: true },
    budgetMin: { type: Number, min: 0 },
    budgetMax: { type: Number, min: 0 },
    city: { type: String, required: true, trim: true, index: true },
    localities: [{ type: String, trim: true }],
    bedrooms: { type: Number, min: 0 },
    bathrooms: { type: Number, min: 0 },
    description: { type: String, trim: true, maxlength: 2000 },
    pitchCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['open', 'fulfilled', 'closed'],
      default: 'open',
      index: true,
    },
  },
  { timestamps: true }
);

export const Requirement = model<IRequirementDocument>('Requirement', requirementSchema);
