import { Schema, model, Document, Types } from 'mongoose';

export interface IAgentDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  licenseNumber?: string;
  experienceYears?: number;
  agencyName?: string;
  city: string;
  operatingLocalities: string[];
  rating: number;
  reviewCount: number;
  dealsClosed?: number;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const agentSchema = new Schema<IAgentDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    licenseNumber: { type: String, trim: true },
    experienceYears: { type: Number, min: 0, default: 0 },
    agencyName: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    operatingLocalities: [{ type: String, trim: true }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    dealsClosed: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

agentSchema.index({ city: 1, operatingLocalities: 1 });

export const Agent = model<IAgentDocument>('Agent', agentSchema);
