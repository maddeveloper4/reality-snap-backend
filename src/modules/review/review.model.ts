import { Schema, model, Document, Types } from 'mongoose';

export type ReviewTargetType = 'property' | 'project' | 'builder' | 'vendor' | 'agent';

export interface IReviewDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  targetType: ReviewTargetType;
  targetId: Types.ObjectId;
  rating: number;
  comment?: string;
  photos?: string[];
  isVerifiedBuyer: boolean;
  project?: string;
  completedDate?: string;
  helpfulCount: number;
  helpfulUsers: Types.ObjectId[];
  reply?: {
    message: string;
    repliedAt: Date;
    repliedBy: Types.ObjectId;
  };
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReviewDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: {
      type: String,
      enum: ['property', 'project', 'builder', 'vendor', 'agent'],
      required: true,
      index: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 2000 },
    project: { type: String, trim: true, maxlength: 200 },
    completedDate: { type: String, trim: true },
    photos: [{ type: String, trim: true }],
    isVerifiedBuyer: { type: Boolean, default: false, index: true },
    helpfulCount: { type: Number, default: 0, min: 0 },
    helpfulUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    reply: {
      message: { type: String, trim: true, maxlength: 2000 },
      repliedAt: { type: Date },
      repliedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
  },
  { timestamps: true }
);

reviewSchema.index({ targetType: 1, targetId: 1 });
reviewSchema.index({ user: 1, targetType: 1, targetId: 1 }, { unique: true });

export const Review = model<IReviewDocument>('Review', reviewSchema);
