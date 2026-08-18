import { Schema, model, Document, Types } from 'mongoose';

export type ReviewTargetType = 'property' | 'builder' | 'vendor' | 'agent';

export interface IReviewDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  targetType: ReviewTargetType;
  targetId: Types.ObjectId;
  rating: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReviewDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: {
      type: String,
      enum: ['property', 'builder', 'vendor', 'agent'],
      required: true,
      index: true,
    },

    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

reviewSchema.index({ targetType: 1, targetId: 1 });
reviewSchema.index({ user: 1, targetType: 1, targetId: 1 }, { unique: true });

export const Review = model<IReviewDocument>('Review', reviewSchema);
