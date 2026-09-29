import { Schema, model, Document, Types } from 'mongoose';

export type AuctionStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';

export type AuctionDocumentCategory =
  | 'auction_notice'
  | 'sale_notice'
  | 'drt_order'
  | 'property_details'
  | 'sale_terms'
  | 'emd_details'
  | 'title_report'
  | 'other';

export interface IAuctionDocumentAttachment {
  _id?: Types.ObjectId;
  name: string;
  url: string;
  category?: AuctionDocumentCategory;
  uploadedAt?: Date;
}

export interface IBankDetails {
  name?: string;
  branch?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
}

export interface IAuctionDocument extends Document<Types.ObjectId> {
  auctionId?: string;
  property: Types.ObjectId;
  title: string;
  startingBid: number;
  reservePrice?: number;
  minBidIncrement: number;
  currentHighestBid: number;
  highestBidder?: Types.ObjectId;
  winnerId?: Types.ObjectId;
  winningBidAmount?: number;
  completedAt?: Date;
  status: AuctionStatus;
  startTime: Date;
  endTime: Date;
  terms?: string;
  brochureUrl?: string;
  images?: string[];
  documents?: IAuctionDocumentAttachment[];
  bankDetails?: IBankDetails;
  emdAmount?: number;
  propertySpecs?: { label: string; value: string }[];
  inspectionSchedule?: { date: Date; startTime: string; endTime: string; notes?: string }[];
  reminder24hSent?: boolean;
  reminder1hSent?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const auctionSchema = new Schema<IAuctionDocument>(
  {
    auctionId: { type: String, trim: true, sparse: true, index: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 150 },
    startingBid: { type: Number, required: true, min: 0 },
    reservePrice: { type: Number, min: 0 },
    minBidIncrement: { type: Number, required: true, min: 100 },
    currentHighestBid: { type: Number, default: 0, min: 0 },
    highestBidder: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
    winnerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    winningBidAmount: { type: Number, default: null },
    completedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed', 'cancelled'],
      default: 'upcoming',
      index: true,
    },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, required: true, index: true },
    terms: { type: String, trim: true, maxlength: 3000 },
    brochureUrl: { type: String, trim: true },
    images: [{ type: String, trim: true }],
    bankDetails: {
      name: { type: String, trim: true },
      branch: { type: String, trim: true },
      contactPerson: { type: String, trim: true },
      phone: { type: String, trim: true },
      email: { type: String, trim: true },
    },
    emdAmount: { type: Number, min: 0 },
    propertySpecs: [
      {
        label: { type: String, trim: true },
        value: { type: String, trim: true },
      },
    ],
    inspectionSchedule: [
      {
        date: { type: Date },
        startTime: { type: String, trim: true },
        endTime: { type: String, trim: true },
        notes: { type: String, trim: true },
      },
    ],
    reminder24hSent: { type: Boolean, default: false, index: true },
    reminder1hSent: { type: Boolean, default: false, index: true },
    documents: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
        category: {
          type: String,
          enum: ['auction_notice', 'sale_notice', 'drt_order', 'property_details', 'sale_terms', 'emd_details', 'title_report', 'other'],
          default: 'other',
        },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

auctionSchema.index({ status: 1, 'bankDetails.name': 1 });

export const Auction = model<IAuctionDocument>('Auction', auctionSchema);
