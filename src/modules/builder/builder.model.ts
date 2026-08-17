import { Schema, model, Document, Types } from 'mongoose';

export interface IBuilderDocument extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  establishedYear?: number;
  totalProjects: number;
  completedProjects: number;
  ongoingProjects: number;
  rating: number;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  city: string;
  isVerified: boolean;
  owner?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const builderSchema = new Schema<IBuilderDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    logo: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 4000 },
    establishedYear: { type: Number, min: 1800, max: 2100 },
    totalProjects: { type: Number, default: 0, min: 0 },
    completedProjects: { type: Number, default: 0, min: 0 },
    ongoingProjects: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    contactEmail: { type: String, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },
    website: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    isVerified: { type: Boolean, default: false, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
  },
  { timestamps: true }
);

builderSchema.index({ name: 'text', city: 'text' });

export const Builder = model<IBuilderDocument>('Builder', builderSchema);
