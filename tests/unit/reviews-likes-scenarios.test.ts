import { ReviewService } from '../../src/modules/review/review.service';
import { Review } from '../../src/modules/review/review.model';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Agent } from '../../src/modules/agent/agent.model';
import { UserService } from '../../src/modules/user/user.service';
import { User } from '../../src/modules/user/user.model';
import { QAService } from '../../src/modules/qa/qa.service';
import { Question } from '../../src/modules/qa/qa.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

// Mocks
jest.mock('../../src/modules/review/review.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/vendor/vendor.model');
jest.mock('../../src/modules/agent/agent.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/qa/qa.model');
jest.mock('../../src/utils', () => {
  const actual = jest.requireActual('../../src/utils');
  return {
    ...actual,
    sendEmail: jest.fn().mockResolvedValue(true),
  };
});

describe('End-to-End Scenario Flow: Reviews, Likes & Feedback System Audit', () => {
  const buyerId = new Types.ObjectId().toString();
  const ownerId = new Types.ObjectId().toString();
  const propertyId = new Types.ObjectId().toString();
  const projectId = new Types.ObjectId().toString();
  const builderId = new Types.ObjectId().toString();
  const vendorId = new Types.ObjectId().toString();
  const agentId = new Types.ObjectId().toString();
  const reviewId = new Types.ObjectId().toString();
  const questionId = new Types.ObjectId().toString();
  const answerId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // =========================================================================
  // SCENARIO 1: REVIEW SUBMISSION ACROSS ALL 5 ENTITY TYPES
  // =========================================================================
  describe('Scenario 1: Review Submission Across All Target Entity Types', () => {
    it('1.1 Should submit review for Property with verified buyer badge', async () => {
      (Property.findById as jest.Mock).mockResolvedValue({ _id: propertyId, title: 'Luxury Villa' });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        targetType: 'property',
        targetId: new Types.ObjectId(propertyId),
        rating: 5,
        comment: 'Stunning property with panoramic views',
        isVerifiedBuyer: true,
      });
      (Review.aggregate as jest.Mock).mockResolvedValue([]);

      const result = await ReviewService.createReview(buyerId, {
        targetType: 'property',
        targetId: propertyId,
        rating: 5,
        comment: 'Stunning property with panoramic views',
        isVerifiedBuyer: true,
      });

      expect(Property.findById).toHaveBeenCalled();
      expect(result.rating).toBe(5);
      expect(result.isVerifiedBuyer).toBe(true);
    });

    it('1.2 Should submit review for Agent and trigger rating recalculation', async () => {
      (Agent.findById as jest.Mock).mockResolvedValue({ _id: agentId, user: ownerId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        targetType: 'agent',
        targetId: new Types.ObjectId(agentId),
        rating: 4,
      });
      (Review.aggregate as jest.Mock).mockResolvedValue([{ _id: agentId, avgRating: 4.25, count: 4 }]);
      (Agent.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const result = await ReviewService.createReview(buyerId, {
        targetType: 'agent',
        targetId: agentId,
        rating: 4,
        comment: 'Professional guidance',
      });

      expect(Agent.findById).toHaveBeenCalled();
      expect(Agent.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(agentId) },
        { rating: 4.3, reviewCount: 4 }
      );
      expect(result.rating).toBe(4);
    });

    it('1.3 Should submit review for Builder and update builder rating', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({ _id: builderId, owner: ownerId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        targetType: 'builder',
        targetId: new Types.ObjectId(builderId),
        rating: 5,
      });
      (Review.aggregate as jest.Mock).mockResolvedValue([{ _id: builderId, avgRating: 4.8, count: 12 }]);
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const result = await ReviewService.createReview(buyerId, {
        targetType: 'builder',
        targetId: builderId,
        rating: 5,
      });

      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(builderId) },
        { rating: 4.8, reviewCount: 12 }
      );
    });

    it('1.4 Should submit review for Vendor and update vendor rating', async () => {
      (Vendor.findById as jest.Mock).mockResolvedValue({ _id: vendorId, owner: ownerId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        targetType: 'vendor',
        targetId: new Types.ObjectId(vendorId),
        rating: 5,
      });
      (Review.aggregate as jest.Mock).mockResolvedValue([{ _id: vendorId, avgRating: 4.9, count: 8 }]);
      (Vendor.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      await ReviewService.createReview(buyerId, {
        targetType: 'vendor',
        targetId: vendorId,
        rating: 5,
      });

      expect(Vendor.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(vendorId) },
        { rating: 4.9, reviewCount: 8 }
      );
    });

    it('1.5 Should submit review for Project and update project rating', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({ _id: projectId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        targetType: 'project',
        targetId: new Types.ObjectId(projectId),
        rating: 4,
      });
      (Review.aggregate as jest.Mock).mockResolvedValue([{ _id: projectId, avgRating: 4.0, count: 5 }]);
      (Project.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      await ReviewService.createReview(buyerId, {
        targetType: 'project',
        targetId: projectId,
        rating: 4,
      });

      expect(Project.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(projectId) },
        { rating: 4.0, reviewCount: 5 }
      );
    });
  });

  // =========================================================================
  // SCENARIO 2: REVIEW VALIDATION & ERROR GUARDS
  // =========================================================================
  describe('Scenario 2: Review Error Handling & Guard Rails', () => {
    it('2.1 Should prevent duplicate review by same user on same target entity (409 Conflict)', async () => {
      (Property.findById as jest.Mock).mockResolvedValue({ _id: propertyId });
      (Review.findOne as jest.Mock).mockResolvedValue({ _id: 'existing-review' });

      await expect(
        ReviewService.createReview(buyerId, {
          targetType: 'property',
          targetId: propertyId,
          rating: 4,
        })
      ).rejects.toThrow('You have already submitted a review for this entity');
    });

    it('2.2 Should throw 404 when target entity does not exist', async () => {
      (Property.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ReviewService.createReview(buyerId, {
          targetType: 'property',
          targetId: propertyId,
          rating: 4,
        })
      ).rejects.toThrow('Property not found');
    });
  });

  // =========================================================================
  // SCENARIO 3: REVIEW QUERY & FILTERING
  // =========================================================================
  describe('Scenario 3: Review Querying, Filtering & Pagination', () => {
    it('3.1 Should return populated reviews with metadata pagination', async () => {
      const mockReviews = [
        {
          _id: reviewId,
          targetType: 'property',
          targetId: propertyId,
          rating: 5,
          user: { name: 'Alice Buyer', avatar: 'https://cdn.example.com/avatar.jpg' },
          helpfulCount: 3,
        },
      ];

      const populateUserMock = jest.fn().mockReturnThis();
      const populateReplyMock = jest.fn().mockReturnThis();
      const sortMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockResolvedValue(mockReviews);

      (Review.find as jest.Mock).mockReturnValue({
        populate: populateUserMock.mockReturnValue({
          populate: populateReplyMock.mockReturnValue({
            sort: sortMock.mockReturnValue({
              skip: skipMock.mockReturnValue({
                limit: limitMock,
              }),
            }),
          }),
        }),
      });
      (Review.countDocuments as jest.Mock).mockResolvedValue(1);

      const res = await ReviewService.getReviews({
        targetType: 'property',
        targetId: propertyId,
        page: 1,
        limit: 10,
      });

      expect(res.reviews).toHaveLength(1);
      expect(res.meta.total).toBe(1);
      expect(res.meta.totalPages).toBe(1);
      expect(res.reviews[0].helpfulCount).toBe(3);
    });
  });

  // =========================================================================
  // SCENARIO 4: REVIEW UPDATE & DELETION LIFECYCLE
  // =========================================================================
  describe('Scenario 4: Review Updating, Deletion & Recalculation', () => {
    it('4.1 Should allow author to update review and recalculate rating', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        user: buyerId,
        targetType: 'vendor',
        targetId: new Types.ObjectId(vendorId),
        rating: 3,
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);
      (Review.aggregate as jest.Mock).mockResolvedValue([{ _id: vendorId, avgRating: 4.5, count: 2 }]);
      (Vendor.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const updated = await ReviewService.updateReview(reviewId, buyerId, 'buyer', {
        rating: 5,
        comment: 'Updated: Excellent experience after resolution',
      });

      expect(reviewDoc.save).toHaveBeenCalled();
      expect(updated.rating).toBe(5);
      expect(Vendor.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(vendorId) },
        { rating: 4.5, reviewCount: 2 }
      );
    });

    it('4.2 Should reject review update from non-author with 403 Forbidden', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        user: 'other-user-id',
        targetType: 'vendor',
        targetId: new Types.ObjectId(vendorId),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);

      await expect(
        ReviewService.updateReview(reviewId, buyerId, 'buyer', { rating: 1 })
      ).rejects.toThrow('Unauthorized: You can only edit your own reviews');
    });

    it('4.3 Should delete review and recalculate target rating', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        user: buyerId,
        targetType: 'vendor',
        targetId: new Types.ObjectId(vendorId),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);
      (Review.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });
      (Review.aggregate as jest.Mock).mockResolvedValue([]);
      (Vendor.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const res = await ReviewService.deleteReview(reviewId, buyerId, 'buyer');

      expect(Review.deleteOne).toHaveBeenCalledWith({ _id: reviewId });
      expect(Vendor.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(vendorId) },
        { rating: 0, reviewCount: 0 }
      );
      expect(res.message).toBe('Review deleted successfully');
    });
  });

  // =========================================================================
  // SCENARIO 5: OFFICIAL ENTITY OWNER REPLIES
  // =========================================================================
  describe('Scenario 5: Entity Owner Official Replies to Reviews', () => {
    it('5.1 Should allow verified vendor owner to post official reply', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        targetType: 'vendor',
        targetId: new Types.ObjectId(vendorId),
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);
      (Vendor.findById as jest.Mock).mockResolvedValue({ _id: vendorId, owner: ownerId });

      const res = await ReviewService.replyToReview(reviewId, ownerId, 'vendor', 'Thank you for your review!');

      expect(reviewDoc.save).toHaveBeenCalled();
      expect(res.reply?.message).toBe('Thank you for your review!');
    });

    it('5.2 Should reject unauthorized non-owner from posting reply with 403', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        targetType: 'vendor',
        targetId: new Types.ObjectId(vendorId),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);
      (Vendor.findById as jest.Mock).mockResolvedValue({ _id: vendorId, owner: 'real-owner-id' });

      await expect(
        ReviewService.replyToReview(reviewId, buyerId, 'buyer', 'Unauthorized reply')
      ).rejects.toThrow('Unauthorized: You can only reply to reviews on your own vendor profile');
    });
  });

  // =========================================================================
  // SCENARIO 6: REVIEW "LIKE" / HELPFUL VOTES
  // =========================================================================
  describe('Scenario 6: Review Helpful Voting ("Likes")', () => {
    it('6.1 Should mark review as helpful (Like review) and increment count', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        helpfulUsers: [],
        helpfulCount: 0,
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);

      const res = await ReviewService.markHelpful(reviewId, buyerId);

      expect(res.helpfulCount).toBe(1);
      expect(res.hasVoted).toBe(true);
      expect(res.message).toBe('Marked review as helpful');
      expect(reviewDoc.save).toHaveBeenCalled();
    });

    it('6.2 Should toggle helpful vote (Unlike review) and decrement count', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        helpfulUsers: [new Types.ObjectId(buyerId)],
        helpfulCount: 1,
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);

      const res = await ReviewService.markHelpful(reviewId, buyerId);

      expect(res.helpfulCount).toBe(0);
      expect(res.hasVoted).toBe(false);
      expect(res.message).toBe('Helpful vote removed');
      expect(reviewDoc.save).toHaveBeenCalled();
    });

    it('6.3 Should support multiple distinct users upvoting the same review', async () => {
      const user2Id = new Types.ObjectId().toString();
      const reviewDoc: any = {
        _id: reviewId,
        helpfulUsers: [new Types.ObjectId(buyerId)],
        helpfulCount: 1,
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);

      const res = await ReviewService.markHelpful(reviewId, user2Id);

      expect(res.helpfulCount).toBe(2);
      expect(res.hasVoted).toBe(true);
      expect(reviewDoc.helpfulUsers).toHaveLength(2);
    });

    it('6.4 Should enforce non-negative floor on helpful count', async () => {
      const reviewDoc: any = {
        _id: reviewId,
        helpfulUsers: [new Types.ObjectId(buyerId)],
        helpfulCount: 0, // In case of data inconsistency
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(reviewDoc);

      const res = await ReviewService.markHelpful(reviewId, buyerId);

      expect(res.helpfulCount).toBe(0); // Clamped at 0
      expect(res.hasVoted).toBe(false);
    });
  });

  // =========================================================================
  // SCENARIO 7: PROPERTY "LIKE" / FAVORITES
  // =========================================================================
  describe('Scenario 7: Property Favoriting ("Likes / Saved Properties")', () => {
    it('7.1 Should save/like property to user favorites when not yet saved', async () => {
      const userDoc: any = {
        _id: buyerId,
        savedProperties: [],
        save: jest.fn().mockResolvedValue(true),
      };
      (User.findById as jest.Mock).mockResolvedValue(userDoc);

      const res = await UserService.toggleSaveProperty(buyerId, propertyId);

      expect(res.isSaved).toBe(true);
      expect(res.savedProperties).toHaveLength(1);
      expect(userDoc.save).toHaveBeenCalled();
    });

    it('7.2 Should unsave/unlike property from user favorites when already saved', async () => {
      const userDoc: any = {
        _id: buyerId,
        savedProperties: [new Types.ObjectId(propertyId)],
        save: jest.fn().mockResolvedValue(true),
      };
      (User.findById as jest.Mock).mockResolvedValue(userDoc);

      const res = await UserService.toggleSaveProperty(buyerId, propertyId);

      expect(res.isSaved).toBe(false);
      expect(res.savedProperties).toHaveLength(0);
      expect(userDoc.save).toHaveBeenCalled();
    });
  });

  // =========================================================================
  // SCENARIO 8: VENDOR "LIKE" / FAVORITES
  // =========================================================================
  describe('Scenario 8: Vendor Favoriting ("Saved Vendors")', () => {
    it('8.1 Should save vendor to user favorites via $addToSet', async () => {
      (Vendor.exists as jest.Mock).mockResolvedValue({ _id: vendorId });
      (User.findByIdAndUpdate as jest.Mock).mockResolvedValue({ _id: buyerId });

      const res = await UserService.saveVendor(buyerId, vendorId);

      expect(res.message).toBe('Vendor saved successfully');
      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        buyerId,
        { $addToSet: { savedVendors: new Types.ObjectId(vendorId) } },
        { new: true }
      );
    });

    it('8.2 Should remove vendor from user favorites via $pull', async () => {
      (User.findByIdAndUpdate as jest.Mock).mockResolvedValue({ _id: buyerId });

      const res = await UserService.unsaveVendor(buyerId, vendorId);

      expect(res.message).toBe('Vendor removed from saved vendors');
      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        buyerId,
        { $pull: { savedVendors: new Types.ObjectId(vendorId) } },
        { new: true }
      );
    });

    it('8.3 Should return 404 when saving non-existent vendor', async () => {
      (Vendor.exists as jest.Mock).mockResolvedValue(null);

      await expect(UserService.saveVendor(buyerId, vendorId)).rejects.toThrow('Vendor not found');
    });
  });

  // =========================================================================
  // SCENARIO 9: Q&A HELPFUL VOTES ("LIKES")
  // =========================================================================
  describe('Scenario 9: Q&A Helpful Upvotes ("Likes")', () => {
    it('9.1 Should toggle helpful vote on Question (upvote and unlike)', async () => {
      const questionDoc: any = {
        _id: questionId,
        helpfulUsers: [],
        helpfulCount: 0,
        save: jest.fn().mockResolvedValue(true),
      };
      (Question.findById as jest.Mock).mockResolvedValue(questionDoc);

      // Upvote
      const upvoteRes = await QAService.toggleHelpfulQuestion(questionId, buyerId);
      expect(upvoteRes.helpfulCount).toBe(1);
      expect(upvoteRes.hasVoted).toBe(true);

      // Unlike (toggle again)
      const unlikeRes = await QAService.toggleHelpfulQuestion(questionId, buyerId);
      expect(unlikeRes.helpfulCount).toBe(0);
      expect(unlikeRes.hasVoted).toBe(false);
    });

    it('9.2 Should toggle helpful vote on Answer inside Question', async () => {
      const questionDoc: any = {
        _id: questionId,
        answers: [
          {
            _id: new Types.ObjectId(answerId),
            helpfulUsers: [],
            helpfulCount: 0,
          },
        ],
        save: jest.fn().mockResolvedValue(true),
      };
      (Question.findById as jest.Mock).mockResolvedValue(questionDoc);

      // Upvote answer
      const upvoteRes = await QAService.toggleHelpfulAnswer(questionId, answerId, buyerId);
      expect(upvoteRes.helpfulCount).toBe(1);
      expect(upvoteRes.hasVoted).toBe(true);

      // Unlike answer
      const unlikeRes = await QAService.toggleHelpfulAnswer(questionId, answerId, buyerId);
      expect(unlikeRes.helpfulCount).toBe(0);
      expect(unlikeRes.hasVoted).toBe(false);
    });
  });
});
