import { Schema, model, Document, Types } from 'mongoose';

export type AuctionStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';

export interface IAuctionDocument extends Document<Types.ObjectId> {
  property: Types.ObjectId;
  title: string;
  startingBid: number;
  reservePrice?: number;
  minBidIncrement: number;
  currentHighestBid: number;
  highestBidder?: Types.ObjectId;
  status: AuctionStatus;
  startTime: Date;
  endTime: Date;
  terms?: string;
  brochureUrl?: string;
  images?: string[];
  documents?: Array<{ name: string; url: string }>;
  createdAt: Date;
  updatedAt: Date;
}

const auctionSchema = new Schema<IAuctionDocument>(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 150 },
    startingBid: { type: Number, required: true, min: 0 },
    reservePrice: { type: Number, min: 0 },
    minBidIncrement: { type: Number, required: true, min: 100 },
    currentHighestBid: { type: Number, default: 0, min: 0 },
    highestBidder: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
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
    documents: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

export const Auction = model<IAuctionDocument>('Auction', auctionSchema);
