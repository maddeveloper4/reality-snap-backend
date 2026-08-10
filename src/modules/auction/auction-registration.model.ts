import { Schema, model, Document, Types } from 'mongoose';

export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export interface IAuctionRegistrationDocument extends Document<Types.ObjectId> {
  auction: Types.ObjectId;
  user: Types.ObjectId;
  depositPaid: boolean;
  depositTransactionId?: string;
  status: RegistrationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const auctionRegistrationSchema = new Schema<IAuctionRegistrationDocument>(
  {
    auction: { type: Schema.Types.ObjectId, ref: 'Auction', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    depositPaid: { type: Boolean, default: false },
    depositTransactionId: { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

auctionRegistrationSchema.index({ auction: 1, user: 1 }, { unique: true });

export const AuctionRegistration = model<IAuctionRegistrationDocument>(
  'AuctionRegistration',
  auctionRegistrationSchema
);
