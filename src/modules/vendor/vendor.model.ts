import { Schema, model, Document, Types } from 'mongoose';

export type VendorCategory =
  | 'interior_design'
  | 'legal_advisory'
  | 'architecture'
  | 'home_loans'
  | 'cleaning'
  | 'packers_movers'
  | 'general_maintenance';

export interface IVendorDocument extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  category: VendorCategory;
  description?: string;
  phone: string;
  email: string;
  website?: string;
  city: string;
  address?: string;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  yearsInOperation?: number;
  teamSize?: number;
  cities?: string[];
  availability?: boolean;
  whatsappNumber?: string;
  pricing?: {
    type?: string;
    startingPrice?: number;
    currency?: string;
  };
  logo?: string;
  coverImage?: string;
  portfolio: Array<{
    title: string;
    description?: string;
    images?: string[];
    videoUrls?: string[];
  }>;
  owner?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const vendorSchema = new Schema<IVendorDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    category: {
      type: String,
      enum: [
        'interior_design',
        'legal_advisory',
        'architecture',
        'home_loans',
        'cleaning',
        'packers_movers',
        'general_maintenance',
      ],
      required: true,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 3000 },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    website: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    address: { type: String, trim: true },
    yearsInOperation: { type: Number },
    teamSize: { type: Number },
    cities: [{ type: String }],
    availability: { type: Boolean, default: true },
    whatsappNumber: { type: String, trim: true },
    pricing: {
      type: { type: String },
      startingPrice: { type: Number },
      currency: { type: String, default: 'INR' },
    },
    logo: { type: String, trim: true },
    coverImage: { type: String, trim: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false, index: true },
    portfolio: [
      {
        title: { type: String, required: true },
        description: { type: String },
        images: [{ type: String }],
        videoUrls: [{ type: String }],
      },
    ],
    owner: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
  },
  { timestamps: true }
);

vendorSchema.index({ name: 'text', city: 'text', description: 'text' });

export const Vendor = model<IVendorDocument>('Vendor', vendorSchema);
