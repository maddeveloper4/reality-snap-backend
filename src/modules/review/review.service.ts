import { Review } from './review.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { Agent } from '../agent/agent.model';
import { Property } from '../property/property.model';
import { CreateReviewInput, ReviewQueryInput } from './review.validator';
import { AppError } from '../../utils';
import { Types } from 'mongoose';

export class ReviewService {
  private static async recalculateTargetRating(targetType: string, targetId: Types.ObjectId) {
    const stats = await Review.aggregate([
      { $match: { targetType, targetId } },
      { $group: { _id: '$targetId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    const avgRating = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;
    const count = stats.length > 0 ? stats[0].count : 0;

    if (targetType === 'builder') {
      await Builder.updateOne({ _id: targetId }, { rating: avgRating });
    } else if (targetType === 'vendor') {
      await Vendor.updateOne({ _id: targetId }, { rating: avgRating, reviewCount: count });
    } else if (targetType === 'agent') {
      await Agent.updateOne({ _id: targetId }, { rating: avgRating, reviewCount: count });
    }
  }

  static async createReview(userId: string, input: CreateReviewInput) {
    const targetObjId = new Types.ObjectId(input.targetId);

    // Validate target entity existence
    if (input.targetType === 'property') {
      const exists = await Property.findById(targetObjId);
      if (!exists) throw new AppError('Property not found', 404);
    } else if (input.targetType === 'builder') {
      const exists = await Builder.findById(targetObjId);
      if (!exists) throw new AppError('Builder not found', 404);
    } else if (input.targetType === 'vendor') {
      const exists = await Vendor.findById(targetObjId);
      if (!exists) throw new AppError('Vendor not found', 404);
    } else if (input.targetType === 'agent') {
      const exists = await Agent.findById(targetObjId);
      if (!exists) throw new AppError('Agent not found', 404);
    }

    const existing = await Review.findOne({
      user: userId,
      targetType: input.targetType,
      targetId: targetObjId,
    });

    if (existing) {
      throw new AppError('You have already submitted a review for this entity', 409);
    }

    const review = await Review.create({
      ...input,
      user: new Types.ObjectId(userId),
      targetId: targetObjId,
    });

    // Recalculate average rating out-of-band
    this.recalculateTargetRating(input.targetType, targetObjId).catch(console.error);

    return review;
  }


  static async getReviews(query: ReviewQueryInput) {
    const filter = {
      targetType: query.targetType,
      targetId: new Types.ObjectId(query.targetId),
    };

    const skip = (query.page - 1) * query.limit;

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('user', 'name avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Review.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      reviews,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }
}
