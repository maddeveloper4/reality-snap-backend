import { Schema, model, Document, Types } from 'mongoose';
import { IdGeneratorService } from '../../services/id-generator.service';

export interface IBuilderAward {
  _id?: Types.ObjectId;
  title: string;
  issuedBy: string;
  year: number;
  category?: 'architecture' | 'sustainability' | 'delivery_excellence' | 'luxury' | 'affordable_housing' | 'other';
  certificateUrl?: string;
  isVerified: boolean;
  createdAt?: Date;
}

export interface IBuilderAccreditation {
  _id?: Types.ObjectId;
  name: string;
  body: string;
  certificateUrl?: string;
  validUntil?: Date;
  isVerified?: boolean;
  createdAt?: Date;
}

export interface IBuilderPortfolioItem {
  _id?: Types.ObjectId;
  title: string;
  description?: string;
  images?: string[];
  videoUrls?: string[];
  virtualTourUrl?: string;
  completionYear?: number;
  location?: string;
}

export interface IBuilderDocument extends Document<Types.ObjectId> {
  name: string;
  builderId?: string;
  slug: string;
  logo?: string;
  coverImage?: string;
  description?: string;
  establishedYear?: number;
  totalProjects: number;
  completedProjects: number;
  ongoingProjects: number;
  happyCustomers?: number;
  services?: string[];
  rating: number;
  reviewCount: number;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  city: string;
  isVerified: boolean;
  owner?: Types.ObjectId;
  awards?: IBuilderAward[];
  accreditations?: IBuilderAccreditation[];
  portfolio?: IBuilderPortfolioItem[];
  createdAt: Date;
  updatedAt: Date;
}

const builderAwardSchema = new Schema<IBuilderAward>({
  title: { type: String, required: true, trim: true },
  issuedBy: { type: String, required: true, trim: true },
  year: { type: Number, required: true, min: 1950, max: 2100 },
  category: {
    type: String,
    enum: ['architecture', 'sustainability', 'delivery_excellence', 'luxury', 'affordable_housing', 'other'],
    default: 'other',
  },
  certificateUrl: { type: String, trim: true },
  isVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const builderAccreditationSchema = new Schema<IBuilderAccreditation>({
  name: { type: String, required: true, trim: true },
  body: { type: String, required: true, trim: true },
  certificateUrl: { type: String, trim: true },
  validUntil: { type: Date },
  isVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const builderSchema = new Schema<IBuilderDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
    builderId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    logo: { type: String, trim: true },
    coverImage: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 4000 },
    establishedYear: { type: Number, min: 1800, max: 2100 },
    totalProjects: { type: Number, default: 0, min: 0 },
    completedProjects: { type: Number, default: 0, min: 0 },
    ongoingProjects: { type: Number, default: 0, min: 0 },
    happyCustomers: { type: Number, default: 0, min: 0 },
    services: [{ type: String, trim: true }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    contactEmail: { type: String, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },
    website: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    isVerified: { type: Boolean, default: false, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
    awards: [builderAwardSchema],
    accreditations: [builderAccreditationSchema],
    portfolio: [
      {
        title: { type: String, required: true },
        description: { type: String },
        images: [{ type: String }],
        videoUrls: [{ type: String }],
        virtualTourUrl: { type: String, trim: true },
        completionYear: { type: Number },
        location: { type: String, trim: true },
      },
    ],
  },
  { timestamps: true }
);

builderSchema.pre('validate', async function (next) {
  if (this.isNew && !this.builderId) {
    try {
      if (this.owner) {
        const ownerUser: any = await model('User').findById(this.owner).select('customId');
        if (ownerUser && ownerUser.customId) {
          this.builderId = ownerUser.customId;
          return next();
        }
      }
      this.builderId = await IdGeneratorService.getNextId('builder');
    } catch (err: any) {
      return next(err);
    }
  }
  next();
});

builderSchema.index({ name: 'text', city: 'text' });

export const Builder = model<IBuilderDocument>('Builder', builderSchema);
