import { Schema, model, Document, Types } from 'mongoose';

export type ProjectType = 'residential' | 'commercial' | 'mixed';
export type ProjectStatus = 'upcoming' | 'under_construction' | 'ready_to_move';

export interface IProjectDocument extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  builder: Types.ObjectId;
  description: string;
  projectType: ProjectType;
  status: ProjectStatus;
  possessionDate?: Date;
  reraNumber?: string;
  totalUnits?: number;
  priceRange?: {
    min?: number;
    max?: number;
  };
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  address: {
    locality: string;
    city: string;
    state: string;
    pincode?: string;
  };
  amenities: string[];
  unitConfigurations: Array<{
    name: string; // e.g. 2BHK, 3BHK, Office Unit
    minAreaSqFt: number;
    maxAreaSqFt: number;
    minPrice: number;
    maxPrice: number;
  }>;
  media: Array<{
    url: string;
    caption?: string;
    order: number;
  }>;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProjectDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    builder: { type: Schema.Types.ObjectId, ref: 'Builder', required: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    projectType: {
      type: String,
      enum: ['residential', 'commercial', 'mixed'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['upcoming', 'under_construction', 'ready_to_move'],
      required: true,
      index: true,
    },
    possessionDate: { type: Date },
    reraNumber: { type: String, trim: true },
    totalUnits: { type: Number },
    priceRange: {
      min: { type: Number },
      max: { type: Number },
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] },
    },
    address: {
      locality: { type: String, required: true, trim: true, index: true },
      city: { type: String, required: true, trim: true, index: true },
      state: { type: String, required: true, trim: true },
      pincode: { type: String, trim: true },
    },
    amenities: [{ type: String }],
    unitConfigurations: [
      {
        name: { type: String, required: true },
        minAreaSqFt: { type: Number, required: true },
        maxAreaSqFt: { type: Number, required: true },
        minPrice: { type: Number, required: true },
        maxPrice: { type: Number, required: true },
      },
    ],
    media: [
      {
        url: { type: String, required: true },
        caption: { type: String },
        order: { type: Number, default: 0 },
      },
    ],
    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

projectSchema.index({ location: '2dsphere' });
projectSchema.index({ name: 'text', description: 'text', 'address.city': 'text' });

export const Project = model<IProjectDocument>('Project', projectSchema);
