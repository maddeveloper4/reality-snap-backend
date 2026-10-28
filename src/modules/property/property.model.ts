import { Schema, model, Document, Types } from 'mongoose';

export const PROPERTY_EXPIRY_DAYS = 45;

export type ListingType = 'sale' | 'rent' | 'lease' | 'buy' | 'sell';
export type PropertyType =
  | 'apartment'
  | 'villa'
  | 'plot'
  | 'commercial'
  | 'office'
  | 'land'
  | 'house'
  | 'independent_house'
  | 'penthouse'
  | 'studio'
  | 'shop'
  | 'warehouse'
  | 'residential_plot'
  | 'commercial_plot'
  | 'agricultural_land'
  | 'residential'
  | 'factory'
  | 'industrial_plot'
  | 'cold_storage'
  | 'hotel_resort'
  | 'serviced_apartment'
  | 'builder_floor'
  | 'farmhouse'
  | 'farm_land'
  | 'coworking';
export type PropertyStatus = 'draft' | 'available' | 'sold' | 'rented' | 'pending' | 'in-auction' | 'expired' | 'rejected';
export type ListingTier = 'basic' | 'featured' | 'premium';

export interface IPropertyDocument extends Document<Types.ObjectId> {
  title: string;
  slug: string;
  description: string;
  price: number;
  listingType: ListingType;
  propertyType: PropertyType;
  propertySubType?: string;
  status: PropertyStatus;
  listingTier: ListingTier;
  address: {
    line1?: string;
    street?: string;
    landmark?: string;
    locality: string;
    city: string;
    state: string;
    pincode?: string;
    country: string;
  };
  location?: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
  parcelPolygon?: {
    type: 'Polygon';
    coordinates: number[][][]; // GeoJSON Polygon: [[[lng, lat], ...]]
  };
  parcelAreaSqm?: number;
  parcelAreaSqFt?: number;
  features: {
    bedrooms?: number;
    bathrooms?: number;
    balconies?: number;
    areaSqFt: number;
    furnishing?: 'unfurnished' | 'semi-furnished' | 'fully-furnished' | 'furnished';
    parking?: number;
    floorNumber?: number;
    floor?: number;
    totalFloors?: number;
    facing?: string;
    age?: string;
    possessionStatus?: string;
  };
  briefing?: string;
  highlights?: Array<{
    icon: string;
    title: string;
    description: string;
  }>;
  amenities: string[];
  media: Array<{
    url: string;
    thumbnailUrl?: string;
    caption?: string;
    order: number;
  }>;
  videoUrl?: string;
  videoUrls?: string[];
  virtualTourUrl?: string;
  ownershipDocument?: string;
  floorPlanUrl?: string;
  floorPlanName?: string;
  brochureUrl?: string;
  brochureName?: string;
  deposit?: number;
  operatingExpense?: number;
  maintenanceFee?: number;
  maintenancePeriod?: 'monthly' | 'quarterly' | 'yearly' | 'one-time';
  priceSheetUrl?: string;
  priceSheetName?: string;
  relistedFrom?: Types.ObjectId;
  relistedAt?: Date;
  owner: Types.ObjectId;
  builder?: Types.ObjectId;
  project?: Types.ObjectId;
  reraNumber?: string;
  views: number;
  leads?: number;
  leadsCount?: number;
  reportsCount?: number;
  isVerified: boolean;
  isFeatured?: boolean;
  featuredExpiresAt?: Date;
  boostExpiresAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const propertySchema = new Schema<IPropertyDocument>(
  {
    title: {
      type: String,
      required: function (this: any) {
        return this.status !== 'draft';
      },
      trim: true,
      maxlength: 160,
      default: function (this: any) {
        return this.status === 'draft' ? 'Untitled Property Draft' : undefined;
      },
      validate: {
        validator: function (this: any, v: string) {
          if (this.status === 'draft') return true;
          return typeof v === 'string' && v.length >= 5 && v.length <= 160;
        },
        message: 'Title must be between 5 and 160 characters',
      },
    },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: {
      type: String,
      required: function (this: any) {
        return this.status !== 'draft';
      },
      trim: true,
      maxlength: 6000,
      default: function (this: any) {
        return this.status === 'draft' ? '' : undefined;
      },
    },
    price: {
      type: Number,
      required: function (this: any) {
        return this.status !== 'draft';
      },
      min: 0,
      default: function (this: any) {
        return this.status === 'draft' ? 0 : undefined;
      },
      index: true,
    },
    listingType: {
      type: String,
      enum: ['sale', 'rent', 'lease', 'buy', 'sell'],
      required: function (this: any) {
        return this.status !== 'draft';
      },
      default: 'sale',
      index: true,
    },
    propertyType: {
      type: String,
      enum: [
        'apartment',
        'villa',
        'plot',
        'commercial',
        'office',
        'land',
        'house',
        'independent_house',
        'penthouse',
        'studio',
        'shop',
        'warehouse',
        'residential_plot',
        'commercial_plot',
        'agricultural_land',
        'residential',
        'factory',
        'industrial_plot',
        'cold_storage',
        'hotel_resort',
        'serviced_apartment',
        'builder_floor',
        'farmhouse',
        'farm_land',
      ],
      required: function (this: any) {
        return this.status !== 'draft';
      },
      default: 'residential',
      index: true,
    },
    propertySubType: { type: String, trim: true },
    status: {
      type: String,
      enum: ['draft', 'available', 'sold', 'rented', 'pending', 'in-auction', 'expired', 'rejected'],
      default: 'available',
      index: true,
    },
    listingTier: {
      type: String,
      enum: ['basic', 'featured', 'premium'],
      default: 'basic',
      index: true,
    },
    deposit: { type: Number, min: 0 },
    operatingExpense: { type: Number, min: 0 },
    maintenanceFee: { type: Number, min: 0 },
    maintenancePeriod: {
      type: String,
      enum: ['monthly', 'quarterly', 'yearly', 'one-time'],
      default: 'monthly',
    },
    priceSheetUrl: { type: String, trim: true },
    priceSheetName: { type: String, trim: true },
    relistedFrom: { type: Schema.Types.ObjectId, ref: 'Property', sparse: true },
    relistedAt: { type: Date },
    address: {
      line1: { type: String, trim: true },
      street: { type: String, trim: true },
      landmark: { type: String, trim: true },
      locality: {
        type: String,
        required: function (this: any) {
          return this.status !== 'draft';
        },
        trim: true,
        index: true,
      },
      city: {
        type: String,
        required: function (this: any) {
          return this.status !== 'draft';
        },
        trim: true,
        index: true,
      },
      state: {
        type: String,
        required: function (this: any) {
          return this.status !== 'draft';
        },
        trim: true,
      },
      pincode: { type: String, trim: true },
      country: { type: String, default: 'India', trim: true },
    },
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] }, // [lng, lat]
    },
    parcelPolygon: {
      type: { type: String, enum: ['Polygon'] },
      coordinates: { type: [[[Number]]] }, // [[[lng, lat], ...]]
    },
    parcelAreaSqm: { type: Number, min: 0 },
    parcelAreaSqFt: { type: Number, min: 0 },
    features: {
      bedrooms: { type: Number, min: 0 },
      bathrooms: { type: Number, min: 0 },
      balconies: { type: Number, min: 0 },
      areaSqFt: {
        type: Number,
        required: function (this: any) {
          return this.status !== 'draft';
        },
        min: 0,
        default: function (this: any) {
          return this.status === 'draft' ? 0 : undefined;
        },
      },
      furnishing: { type: String, enum: ['unfurnished', 'semi-furnished', 'fully-furnished', 'furnished'] },
      parking: { type: Number, min: 0 },
      floorNumber: { type: Number },
      floor: { type: Number },
      totalFloors: { type: Number },
      facing: { type: String, trim: true },
      age: { type: String, trim: true },
      possessionStatus: { type: String, trim: true },
    },
    briefing: { type: String },
    highlights: [
      {
        icon: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String, required: true },
      },
    ],
    amenities: [{ type: String }],
    media: [
      {
        url: { type: String, required: true },
        thumbnailUrl: { type: String },
        caption: { type: String },
        order: { type: Number, default: 0 },
      },
    ],
    videoUrl: { type: String, trim: true },
    videoUrls: [{ type: String, trim: true }],
    virtualTourUrl: { type: String, trim: true },
    ownershipDocument: { type: String, trim: true },
    floorPlanUrl: { type: String, trim: true },
    floorPlanName: { type: String, trim: true },
    brochureUrl: { type: String, trim: true },
    brochureName: { type: String, trim: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    builder: { type: Schema.Types.ObjectId, ref: 'Builder', sparse: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', sparse: true },
    reraNumber: { type: String, trim: true },
    views: { type: Number, default: 0, min: 0 },
    leads: { type: Number, default: 0, min: 0 },
    leadsCount: { type: Number, default: 0, min: 0 },
    reportsCount: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    featuredExpiresAt: { type: Date, index: true },
    boostExpiresAt: { type: Date, index: true },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + PROPERTY_EXPIRY_DAYS * 24 * 60 * 60 * 1000),
      index: true,
    },
  },
  { timestamps: true }
);

propertySchema.pre('validate', function (next) {
  if (!this.slug) {
    const baseSlug = this.title
      ? this.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      : 'draft-prop';
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    this.slug = `${baseSlug || 'draft-prop'}-${Date.now().toString(36)}-${randomSuffix}`;
  }
  next();
});

propertySchema.index({ location: '2dsphere' }, { sparse: true });
propertySchema.index({ parcelPolygon: '2dsphere' }, { sparse: true });
propertySchema.index({
  title: 'text',
  description: 'text',
  'address.city': 'text',
  'address.locality': 'text',
});
propertySchema.index({ status: 1, 'address.city': 1, listingType: 1, propertyType: 1, price: 1 });

export const Property = model<IPropertyDocument>('Property', propertySchema);
