import { Review } from './review.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { Agent } from '../agent/agent.model';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { User } from '../user/user.model';

import { CreateReviewInput, UpdateReviewInput, ReviewQueryInput } from './review.validator';
import { AppError, sendEmail, getNewReviewReceivedEmail } from '../../utils';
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
      await Builder.updateOne({ _id: targetId }, { rating: avgRating, reviewCount: count });
    } else if (targetType === 'vendor') {
      await Vendor.updateOne({ _id: targetId }, { rating: avgRating, reviewCount: count });
    } else if (targetType === 'agent') {
      await Agent.updateOne({ _id: targetId }, { rating: avgRating, reviewCount: count });
    } else if (targetType === 'project') {
      await Project.updateOne({ _id: targetId }, { rating: avgRating, reviewCount: count });
    }
  }

  static async createReview(userId: string | undefined, input: CreateReviewInput) {
    const targetObjId = new Types.ObjectId(input.targetId);

    // Validate target entity existence
    if (input.targetType === 'property') {
      const exists = await Property.findById(targetObjId);
      if (!exists) throw new AppError('Property not found', 404);
    } else if (input.targetType === 'project') {
      const exists = await Project.findById(targetObjId);
      if (!exists) throw new AppError('Project not found', 404);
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

    if (userId) {
      const existing = await Review.findOne({
        user: userId,
        targetType: input.targetType,
        targetId: targetObjId,
      });

      if (existing) {
        throw new AppError('You have already submitted a review for this entity', 409);
      }
    }

    const reviewData: any = {
      ...input,
      targetId: targetObjId,
      isVerifiedBuyer: input.isVerifiedBuyer || false,
    };

    if (userId) {
      reviewData.user = new Types.ObjectId(userId);
      reviewData.isGuest = false;
    } else {
      reviewData.isGuest = true;
      reviewData.reviewerName = input.reviewerName?.trim();
      reviewData.reviewerEmail = input.reviewerEmail?.trim().toLowerCase();
    }

    const review = await Review.create(reviewData);

    await this.recalculateTargetRating(input.targetType, targetObjId);

    // Asynchronously dispatch branded notification email to review target
    const sendNotification = async () => {
      try {
        let reviewerName = input.reviewerName || 'Customer';
        if (userId) {
          const reviewer = await User.findById(userId).select('name');
          if (reviewer?.name) reviewerName = reviewer.name;
        }

        let recipientEmail: string | undefined;
        let recipientName: string | undefined;
        let targetName: string = input.targetType;

        if (input.targetType === 'property') {
          const prop = await Property.findById(targetObjId).populate('owner', 'name email');
          if (prop && (prop.owner as any)?.email) {
            recipientEmail = (prop.owner as any).email;
            recipientName = (prop.owner as any).name;
            targetName = prop.title;
          }
        } else if (input.targetType === 'agent') {
          const ag = await Agent.findById(targetObjId).populate('user', 'name email');
          if (ag && (ag.user as any)?.email) {
            recipientEmail = (ag.user as any).email;
            recipientName = (ag.user as any).name;
            targetName = ag.agencyName || 'Agent Profile';
          }
        } else if (input.targetType === 'vendor') {
          const ven = await Vendor.findById(targetObjId).populate('owner', 'name email');
          if (ven && (ven.owner as any)?.email) {
            recipientEmail = (ven.owner as any).email;
            recipientName = (ven.owner as any).name;
            targetName = ven.name;
          }
        }

        if (recipientEmail) {
          const emailData = getNewReviewReceivedEmail({
            recipientName,
            reviewerName,
            rating: input.rating,
            comment: input.comment || input.title || 'New review submitted',
            targetType: input.targetType,
            targetName,
            reviewId: review._id.toString(),
          });

          await sendEmail({
            to: recipientEmail,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          });
        }
      } catch {
        // Silently catch notification errors
      }
    };

    if (process.env.NODE_ENV === 'test') {
      await sendNotification().catch(() => {});
    } else {
      sendNotification().catch(() => {});
    }

    return review;
  }


  static async getReviews(query: ReviewQueryInput) {
    const filter: Record<string, any> = {};

    if (query.targetType) {
      filter.targetType = query.targetType;
    }

    if (query.targetId) {
      let targetObjId: Types.ObjectId;

      if (Types.ObjectId.isValid(query.targetId)) {
        targetObjId = new Types.ObjectId(query.targetId);
      } else {
        if (query.targetType === 'project') {
          const project = await Project.findOne({ slug: query.targetId.toLowerCase() });
          if (!project) throw new AppError('Project not found', 404);
          targetObjId = project._id as Types.ObjectId;
        } else if (query.targetType === 'builder') {
          const builder = await Builder.findOne({ slug: query.targetId.toLowerCase() });
          if (!builder) throw new AppError('Builder not found', 404);
          targetObjId = builder._id as Types.ObjectId;
        } else if (query.targetType === 'vendor') {
          const vendor = await Vendor.findOne({ slug: query.targetId.toLowerCase() });
          if (!vendor) throw new AppError('Vendor not found', 404);
          targetObjId = vendor._id as Types.ObjectId;
        } else {
          throw new AppError('Invalid target ID format', 400);
        }
      }
      filter.targetId = targetObjId;
    }

    const skip = (query.page - 1) * query.limit;

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('user', 'name avatar')
        .populate('reply.repliedBy', 'name avatar')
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

  static async replyToReview(
    reviewId: string,
    userId: string,
    userRole: string,
    message: string
  ) {
    if (!Types.ObjectId.isValid(reviewId)) {
      throw new AppError('Invalid review ID format', 400);
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      throw new AppError('Review not found', 404);
    }

    // Verify entity ownership or admin role
    if (userRole !== 'admin') {
      if (review.targetType === 'property') {
        const property = await Property.findById(review.targetId);
        if (!property || property.owner.toString() !== userId) {
          throw new AppError('Unauthorized: You can only reply to reviews on your own property listings', 403);
        }
      } else if (review.targetType === 'project') {
        const project = await Project.findById(review.targetId).populate('builder');
        const builderOwner = (project?.builder as any)?.owner?.toString();
        if (!project || !builderOwner || builderOwner !== userId) {
          throw new AppError('Unauthorized: You can only reply to reviews on your own project developments', 403);
        }
      } else if (review.targetType === 'builder') {
        const builder = await Builder.findById(review.targetId);
        if (!builder || builder.owner?.toString() !== userId) {
          throw new AppError('Unauthorized: You can only reply to reviews on your own builder profile', 403);
        }
      } else if (review.targetType === 'vendor') {
        const vendor = await Vendor.findById(review.targetId);
        if (!vendor || vendor.owner?.toString() !== userId) {
          throw new AppError('Unauthorized: You can only reply to reviews on your own vendor profile', 403);
        }
      } else if (review.targetType === 'agent') {
        const agent = await Agent.findById(review.targetId);
        if (!agent || agent.user.toString() !== userId) {
          throw new AppError('Unauthorized: You can only reply to reviews on your own agent profile', 403);
        }
      }
    }

    review.reply = {
      message,
      repliedAt: new Date(),
      repliedBy: new Types.ObjectId(userId),
    };

    await review.save();
    return review;
  }

  static async updateReview(
    reviewId: string,
    userId: string,
    userRole: string,
    input: UpdateReviewInput
  ) {
    if (!Types.ObjectId.isValid(reviewId)) throw new AppError('Invalid review ID format', 400);
    const review = await Review.findById(reviewId);
    if (!review) throw new AppError('Review not found', 404);

    if (review.user?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only edit your own reviews', 403);
    }

    if (input.title !== undefined) review.title = input.title;
    if (input.rating !== undefined) review.rating = input.rating;
    if (input.comment !== undefined) review.comment = input.comment;
    if (input.project !== undefined) review.project = input.project;
    if (input.completedDate !== undefined) review.completedDate = input.completedDate;
    if (input.photos !== undefined) review.photos = input.photos;

    await review.save();
    await this.recalculateTargetRating(review.targetType, review.targetId);
    return review;
  }

  static async deleteReview(
    reviewId: string,
    userId: string,
    userRole: string
  ) {
    if (!Types.ObjectId.isValid(reviewId)) throw new AppError('Invalid review ID format', 400);
    const review = await Review.findById(reviewId);
    if (!review) throw new AppError('Review not found', 404);

    if (review.user?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only delete your own reviews', 403);
    }

    const { targetType, targetId } = review;
    await Review.deleteOne({ _id: reviewId });
    await this.recalculateTargetRating(targetType, targetId);
    return { message: 'Review deleted successfully' };
  }

  static async markHelpful(reviewId: string, userId: string) {
    if (!Types.ObjectId.isValid(reviewId)) throw new AppError('Invalid review ID format', 400);
    const review = await Review.findById(reviewId);
    if (!review) throw new AppError('Review not found', 404);

    const userObjId = new Types.ObjectId(userId);
    const hasVoted = review.helpfulUsers?.some((id) => id.toString() === userId);

    if (hasVoted) {
      review.helpfulUsers = (review.helpfulUsers || []).filter((id) => id.toString() !== userId);
      review.helpfulCount = Math.max(0, (review.helpfulCount || 1) - 1);
    } else {
      if (!review.helpfulUsers) review.helpfulUsers = [];
      review.helpfulUsers.push(userObjId);
      review.helpfulCount = (review.helpfulCount || 0) + 1;
    }

    await review.save();
    return {
      message: hasVoted ? 'Helpful vote removed' : 'Marked review as helpful',
      helpfulCount: review.helpfulCount,
      hasVoted: !hasVoted,
    };
  }
}
