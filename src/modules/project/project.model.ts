import { Schema, model, Document, Types } from 'mongoose';

export type ProjectType = 'residential' | 'commercial' | 'mixed';
export type ProjectStatus = 'upcoming' | 'under_construction' | 'ready_to_move';
export type MilestoneStatus = 'completed' | 'in_progress' | 'pending' | 'delayed';
export type SiteVisitStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';
export type DocumentCategory = 'brochure' | 'floor_plan' | 'rera_certificate' | 'approval' | 'master_plan' | 'other';

export interface IProjectDocument extends Document<Types.ObjectId> {
  name: string;
  title?: string;
  slug: string;
  builder: Types.ObjectId;
  description: string;
  projectType: ProjectType;
  propertyType?: ProjectType;
  status: ProjectStatus;
  possessionDate?: Date;
  reraNumber?: string;
  reraDetails?: {
    reraNumber?: string;
    reraState?: string;
    reraValidTill?: Date;
    reraApproved?: boolean;
    reraRegistrationUrl?: string;
  };
  totalUnits?: number;
  availableUnits?: number;
  priceRange?: {
    min?: number;
    max?: number;
  };
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  parcelPolygon?: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  parcelAreaSqm?: number;
  parcelAreaSqFt?: number;
  address: {
    line1?: string;
    street?: string;
    locality: string;
    city: string;
    state: string;
    pincode?: string;
    country?: string;
  };
  amenities: string[];
  unitConfigurations: Array<{
    _id?: Types.ObjectId;
    name: string; // e.g. 2BHK, 3BHK, Office Unit
    minAreaSqFt: number;
    maxAreaSqFt: number;
    minPrice: number;
    maxPrice: number;
    carpetAreaSqFt?: number;
    superBuiltUpAreaSqFt?: number;
    bedrooms?: number;
    bathrooms?: number;
    availableUnits?: number;
  }>;
  floorPlans: Array<{
    _id?: Types.ObjectId;
    configurationName: string;
    superBuiltUpAreaSqFt?: number;
    carpetAreaSqFt?: number;
    bedrooms?: number;
    bathrooms?: number;
    floorPlanImage: string;
    startingPrice?: number;
    description?: string;
  }>;
  milestones: Array<{
    _id?: Types.ObjectId;
    title: string;
    description?: string;
    targetDate: Date;
    completionDate?: Date;
    status: MilestoneStatus;
    order: number;
    mediaUrl?: string;
  }>;
  bankPartners: Array<{
    _id?: Types.ObjectId;
    name: string;
    logoUrl?: string;
    maxLoanPercentage?: number;
    startingRoi?: number;
    preApproved?: boolean;
    contactPerson?: string;
    contactPhone?: string;
  }>;
  specifications?: {
    structure?: string;
    flooring?: string;
    doorsWindows?: string;
    electrical?: string;
    kitchen?: string;
    sanitary?: string;
    painting?: string;
  };
  documents: Array<{
    _id?: Types.ObjectId;
    name: string;
    url: string;
    fileType: string;
    fileSize?: number;
    category?: DocumentCategory;
    uploadedAt: Date;
  }>;
  media: Array<{
    url: string;
    caption?: string;
    order: number;
    tag?: string;
  }>;
  virtualTourUrl?: string;
  videoWalkthroughUrl?: string;
  masterPlanUrl?: string;
  siteVisits: Array<{
    _id?: Types.ObjectId;
    user?: Types.ObjectId;
    name: string;
    email: string;
    phone: string;
    preferredDate: Date;
    preferredTimeSlot: string;
    attendeesCount: number;
    notes?: string;
    status: SiteVisitStatus;
    createdAt: Date;
  }>;
  viewsCount: number;
  inquiriesCount: number;
  siteVisitsCount: number;
  rating: number;
  reviewCount: number;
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
    reraDetails: {
      reraNumber: { type: String, trim: true },
      reraState: { type: String, trim: true },
      reraValidTill: { type: Date },
      reraApproved: { type: Boolean, default: false },
      reraRegistrationUrl: { type: String, trim: true },
    },
    totalUnits: { type: Number, min: 0 },
    availableUnits: { type: Number, min: 0 },
    priceRange: {
      min: { type: Number, min: 0 },
      max: { type: Number, min: 0 },
    },
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    parcelPolygon: {
      type: { type: String, enum: ['Polygon'] },
      coordinates: { type: [[[Number]]] },
    },
    parcelAreaSqm: { type: Number, min: 0 },
    parcelAreaSqFt: { type: Number, min: 0 },
    address: {
      line1: { type: String, trim: true },
      street: { type: String, trim: true },
      locality: { type: String, required: true, trim: true, index: true },
      city: { type: String, required: true, trim: true, index: true },
      state: { type: String, required: true, trim: true },
      pincode: { type: String, trim: true },
      country: { type: String, default: 'India', trim: true },
    },
    amenities: [{ type: String }],
    unitConfigurations: [
      {
        name: { type: String, required: true },
        minAreaSqFt: { type: Number, required: true, min: 0 },
        maxAreaSqFt: { type: Number, required: true, min: 0 },
        minPrice: { type: Number, required: true, min: 0 },
        maxPrice: { type: Number, required: true, min: 0 },
        carpetAreaSqFt: { type: Number, min: 0 },
        superBuiltUpAreaSqFt: { type: Number, min: 0 },
        bedrooms: { type: Number, min: 0 },
        bathrooms: { type: Number, min: 0 },
        availableUnits: { type: Number, min: 0 },
      },
    ],
    floorPlans: [
      {
        configurationName: { type: String, required: true },
        superBuiltUpAreaSqFt: { type: Number, min: 0 },
        carpetAreaSqFt: { type: Number, min: 0 },
        bedrooms: { type: Number, min: 0 },
        bathrooms: { type: Number, min: 0 },
        floorPlanImage: { type: String, required: true },
        startingPrice: { type: Number, min: 0 },
        description: { type: String, trim: true },
      },
    ],
    milestones: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true },
        targetDate: { type: Date, required: true },
        completionDate: { type: Date },
        status: {
          type: String,
          enum: ['completed', 'in_progress', 'pending', 'delayed'],
          default: 'pending',
        },
        order: { type: Number, default: 0 },
        mediaUrl: { type: String, trim: true },
      },
    ],
    bankPartners: [
      {
        name: { type: String, required: true, trim: true },
        logoUrl: { type: String, trim: true },
        maxLoanPercentage: { type: Number, min: 0, max: 100 },
        startingRoi: { type: Number, min: 0 },
        preApproved: { type: Boolean, default: true },
        contactPerson: { type: String, trim: true },
        contactPhone: { type: String, trim: true },
      },
    ],
    specifications: {
      structure: { type: String, trim: true },
      flooring: { type: String, trim: true },
      doorsWindows: { type: String, trim: true },
      electrical: { type: String, trim: true },
      kitchen: { type: String, trim: true },
      sanitary: { type: String, trim: true },
      painting: { type: String, trim: true },
    },
    documents: [
      {
        name: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
        fileType: { type: String, default: 'pdf' },
        fileSize: { type: Number },
        category: {
          type: String,
          enum: ['brochure', 'floor_plan', 'rera_certificate', 'approval', 'master_plan', 'other'],
          default: 'brochure',
        },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    media: [
      {
        url: { type: String, required: true },
        caption: { type: String },
        order: { type: Number, default: 0 },
        tag: { type: String, trim: true },
      },
    ],
    virtualTourUrl: { type: String, trim: true },
    videoWalkthroughUrl: { type: String, trim: true },
    masterPlanUrl: { type: String, trim: true },
    siteVisits: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, trim: true },
        phone: { type: String, required: true, trim: true },
        preferredDate: { type: Date, required: true },
        preferredTimeSlot: { type: String, required: true, trim: true },
        attendeesCount: { type: Number, default: 1, min: 1 },
        notes: { type: String, trim: true },
        status: {
          type: String,
          enum: ['scheduled', 'completed', 'cancelled', 'no_show'],
          default: 'scheduled',
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    viewsCount: { type: Number, default: 0, min: 0 },
    inquiriesCount: { type: Number, default: 0, min: 0 },
    siteVisitsCount: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

projectSchema.virtual('title').get(function (this: IProjectDocument) {
  return this.name;
});

projectSchema.virtual('propertyType').get(function (this: IProjectDocument) {
  return this.projectType;
});

projectSchema.index({ location: '2dsphere' }, { sparse: true });
projectSchema.index({ parcelPolygon: '2dsphere' }, { sparse: true });
projectSchema.index({ name: 'text', description: 'text', 'address.city': 'text', 'address.locality': 'text' });
projectSchema.index({ status: 1, 'address.city': 1, projectType: 1, isFeatured: 1 });

export const Project = model<IProjectDocument>('Project', projectSchema);
