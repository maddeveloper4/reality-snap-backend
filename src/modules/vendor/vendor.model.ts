import { Schema, model, Document, Types } from 'mongoose';
import { IdGeneratorService } from '../../services/id-generator.service';

export type VendorCategory =
  | 'interior_design'
  | 'interiors'
  | 'legal_advisory'
  | 'legal_analysis'
  | 'architecture'
  | 'home_loans'
  | 'cleaning'
  | 'packers_movers'
  | 'home_essentials'
  | 'general_maintenance'
  | 'electrical'
  | 'plumbing'
  | 'furniture'
  | 'renovation'
  | 'home_vastu'
  | 'property_management'
  | 'landscaping'
  | 'decor'
  | 'flooring_tiles';

export type VendorStatus = 'draft' | 'active' | 'pending' | 'suspended';

export interface IVendorBookingSlot {
  _id?: Types.ObjectId;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "10:00 AM - 11:00 AM"
  status: 'available' | 'booked' | 'blocked';
  bookedBy?: Types.ObjectId;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  userNotes?: string;
  createdAt?: Date;
}

export interface IVendorDocument extends Document<Types.ObjectId> {
  name: string;
  vendorId?: string;
  slug: string;
  category: VendorCategory;
  status: VendorStatus;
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
  completedProjects?: number;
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
    virtualTourUrl?: string;
  }>;
  workingDays?: string[];
  workingHours?: {
    start: string;
    end: string;
    slotDurationMinutes: number;
  };
  primaryCategory?: 'residential' | 'commercial';
  subCategory?: string;
  supportedListingTypes?: Array<'sell' | 'rent' | 'lease'>;
  services?: string[];
  bookingSlots?: IVendorBookingSlot[];
  owner?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const vendorBookingSlotSchema = new Schema<IVendorBookingSlot>({
  date: { type: String, required: true, trim: true, index: true }, // Format: YYYY-MM-DD
  timeSlot: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['available', 'booked', 'blocked'],
    default: 'available',
    index: true,
  },
  bookedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  clientName: { type: String, trim: true },
  clientPhone: { type: String, trim: true },
  clientEmail: { type: String, trim: true, lowercase: true },
  userNotes: { type: String, trim: true, maxlength: 1000 },
  createdAt: { type: Date, default: Date.now },
});

const vendorSchema = new Schema<IVendorDocument>(
  {
    name: {
      type: String,
      required: function (this: any) {
        return this.status !== 'draft';
      },
      trim: true,
      minlength: 2,
      maxlength: 150,
      default: function (this: any) {
        return this.status === 'draft' ? 'Untitled Vendor Draft' : undefined;
      },
    },
    vendorId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    category: {
      type: String,
      enum: [
        'interior_design',
        'interiors',
        'legal_advisory',
        'legal_analysis',
        'architecture',
        'home_loans',
        'cleaning',
        'packers_movers',
        'home_essentials',
        'general_maintenance',
        'electrical',
        'plumbing',
        'furniture',
        'renovation',
        'home_vastu',
        'property_management',
        'landscaping',
        'decor',
        'flooring_tiles',
      ],
      required: function (this: any) {
        return this.status !== 'draft';
      },
      default: 'interior_design',
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'pending', 'suspended'],
      default: 'active',
      index: true,
    },
    primaryCategory: {
      type: String,
      enum: ['residential', 'commercial'],
      index: true,
    },
    subCategory: { type: String, trim: true, index: true },
    supportedListingTypes: [{ type: String, enum: ['sell', 'rent', 'lease'] }],
    services: [{ type: String, trim: true }],
    description: { type: String, trim: true, maxlength: 3000 },
    phone: {
      type: String,
      required: function (this: any) {
        return this.status !== 'draft';
      },
      trim: true,
    },
    email: {
      type: String,
      required: function (this: any) {
        return this.status !== 'draft';
      },
      trim: true,
      lowercase: true,
    },
    website: { type: String, trim: true },
    city: {
      type: String,
      required: function (this: any) {
        return this.status !== 'draft';
      },
      trim: true,
      index: true,
    },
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
    completedProjects: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false, index: true },
    portfolio: [
      {
        title: { type: String, required: true },
        description: { type: String },
        images: [{ type: String }],
        videoUrls: [{ type: String }],
        virtualTourUrl: { type: String, trim: true },
      },
    ],
    workingDays: [{ type: String }],
    workingHours: {
      start: { type: String, default: '09:00' },
      end: { type: String, default: '18:00' },
      slotDurationMinutes: { type: Number, default: 60 },
    },
    bookingSlots: [vendorBookingSlotSchema],
    owner: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
  },
  { timestamps: true }
);

vendorSchema.pre('validate', async function (next) {
  if (!this.slug) {
    const baseSlug = this.name
      ? this.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      : 'draft-vendor';
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    this.slug = `${baseSlug || 'draft-vendor'}-${Date.now().toString(36)}-${randomSuffix}`;
  }

  if (this.isNew && !this.vendorId && this.status !== 'draft') {
    try {
      if (this.owner) {
        const ownerUser: any = await model('User').findById(this.owner).select('customId');
        if (ownerUser && ownerUser.customId) {
          const isTaken = await model('Vendor').exists({ vendorId: ownerUser.customId });
          if (!isTaken) {
            this.vendorId = ownerUser.customId;
            return next();
          }
        }
      }
      this.vendorId = await IdGeneratorService.getNextId('vendor');
    } catch (err: any) {
      return next(err);
    }
  }
  next();
});

vendorSchema.index({ name: 'text', city: 'text', description: 'text' });
vendorSchema.index({ primaryCategory: 1, category: 1 });

export const Vendor = model<IVendorDocument>('Vendor', vendorSchema);
