import { Schema, model, Document, Types } from 'mongoose';

export type AdPlacement = 'hero_banner' | 'search_sidebar' | 'mobile_interstitial' | 'locality_top' | 'sponsored_feed';
export type AdStatus = 'active' | 'paused' | 'expired';
export type SponsoredType = 'banner' | 'property' | 'project' | 'builder';

export interface IAdCreative {
  _id?: Types.ObjectId;
  title: string;
  imageUrl: string;
  targetUrl: string;
  weight: number;
  impressions: number;
  clicks: number;
  tag?: string;
  createdAt?: Date;
}

export interface IAdvertisementDocument extends Document<Types.ObjectId> {
  title: string;
  placement: AdPlacement;
  imageUrl: string;
  targetUrl: string;
  advertiser: Types.ObjectId;
  creatives: IAdCreative[];
  isABTestEnabled: boolean;
  property?: Types.ObjectId;
  project?: Types.ObjectId;
  builder?: Types.ObjectId;
  sponsoredType: SponsoredType;
  targetCities: string[];
  targetLocalities: string[];
  targetPropertyTypes: string[];
  budget: {
    totalBudget?: number;
    dailyBudget?: number;
    spentAmount: number;
    costPerClick?: number;
    costPerImpression?: number;
  };
  priority: number;
  impressions: number;
  clicks: number;
  startDate: Date;
  endDate: Date;
  status: AdStatus;
  tier: string;
  createdAt: Date;
  updatedAt: Date;
}

const adCreativeSchema = new Schema<IAdCreative>(
  {
    title: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true, trim: true },
    targetUrl: { type: String, required: true, trim: true },
    weight: { type: Number, default: 1, min: 1, max: 100 },
    impressions: { type: Number, default: 0, min: 0 },
    clicks: { type: Number, default: 0, min: 0 },
    tag: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const advertisementSchema = new Schema<IAdvertisementDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    placement: {
      type: String,
      enum: ['hero_banner', 'search_sidebar', 'mobile_interstitial', 'locality_top', 'sponsored_feed'],
      required: true,
      index: true,
    },
    imageUrl: { type: String, required: true, trim: true },
    targetUrl: { type: String, required: true, trim: true },
    advertiser: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    creatives: [adCreativeSchema],
    isABTestEnabled: { type: Boolean, default: false },
    property: { type: Schema.Types.ObjectId, ref: 'Property', sparse: true, index: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', sparse: true, index: true },
    builder: { type: Schema.Types.ObjectId, ref: 'Builder', sparse: true, index: true },
    sponsoredType: {
      type: String,
      enum: ['banner', 'property', 'project', 'builder'],
      default: 'banner',
      index: true,
    },
    targetCities: [{ type: String, trim: true }],
    targetLocalities: [{ type: String, trim: true }],
    targetPropertyTypes: [{ type: String, trim: true }],
    budget: {
      totalBudget: { type: Number, min: 0 },
      dailyBudget: { type: Number, min: 0 },
      spentAmount: { type: Number, default: 0, min: 0 },
      costPerClick: { type: Number, default: 0, min: 0 },
      costPerImpression: { type: Number, default: 0, min: 0 },
    },
    priority: { type: Number, default: 1, min: 1, max: 10 },
    impressions: { type: Number, default: 0, min: 0 },
    clicks: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, required: true, default: Date.now },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['active', 'paused', 'expired'],
      default: 'active',
      index: true,
    },
    tier: { type: String, default: 'standard' },
  },
  { timestamps: true }
);

advertisementSchema.index({ placement: 1, status: 1, startDate: 1, endDate: 1 });
advertisementSchema.index({ sponsoredType: 1, status: 1 });
advertisementSchema.index({ targetCities: 1 });
advertisementSchema.index({ targetLocalities: 1 });

export const Advertisement = model<IAdvertisementDocument>('Advertisement', advertisementSchema);
