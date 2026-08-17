import { Schema, model, Document, Types } from 'mongoose';

export type AdPlacement = 'hero_banner' | 'search_sidebar' | 'mobile_interstitial' | 'locality_top';
export type AdStatus = 'active' | 'paused' | 'expired';

export interface IAdvertisementDocument extends Document<Types.ObjectId> {
  title: string;
  placement: AdPlacement;
  imageUrl: string;
  targetUrl: string;
  advertiser: Types.ObjectId;
  impressions: number;
  clicks: number;
  startDate: Date;
  endDate: Date;
  status: AdStatus;
  tier: string;
  createdAt: Date;
  updatedAt: Date;
}

const advertisementSchema = new Schema<IAdvertisementDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    placement: {
      type: String,
      enum: ['hero_banner', 'search_sidebar', 'mobile_interstitial', 'locality_top'],
      required: true,
      index: true,
    },
    imageUrl: { type: String, required: true, trim: true },
    targetUrl: { type: String, required: true, trim: true },
    advertiser: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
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

export const Advertisement = model<IAdvertisementDocument>('Advertisement', advertisementSchema);
