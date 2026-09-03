import { ReviewService } from '../../src/modules/review/review.service';
import { Review } from '../../src/modules/review/review.model';
import { Property } from '../../src/modules/property/property.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Agent } from '../../src/modules/agent/agent.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/review/review.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/vendor/vendor.model');
jest.mock('../../src/modules/agent/agent.model');

describe('Unit: ReviewService', () => {
  const userId = new Types.ObjectId().toString();
  const propertyId = new Types.ObjectId().toString();
  const builderId = new Types.ObjectId().toString();
  const vendorId = new Types.ObjectId().toString();
  const agentId = new Types.ObjectId().toString();
  const reviewId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createReview - validation & existence checks', () => {
    it('should throw AppError 404 when target property is not found', async () => {
      (Property.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ReviewService.createReview(userId, {
          targetType: 'property',
          targetId: propertyId,
          rating: 5,
          comment: 'Great property',
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 404 when target builder is not found', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ReviewService.createReview(userId, {
          targetType: 'builder',
          targetId: builderId,
          rating: 4,
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 404 when target vendor is not found', async () => {
      (Vendor.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ReviewService.createReview(userId, {
          targetType: 'vendor',
          targetId: vendorId,
          rating: 4,
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 404 when target agent is not found', async () => {
      (Agent.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ReviewService.createReview(userId, {
          targetType: 'agent',
          targetId: agentId,
          rating: 5,
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 409 when user has already reviewed the entity', async () => {
      (Property.findById as jest.Mock).mockResolvedValue({ _id: propertyId });
      (Review.findOne as jest.Mock).mockResolvedValue({ _id: reviewId, user: userId });

      await expect(
        ReviewService.createReview(userId, {
          targetType: 'property',
          targetId: propertyId,
          rating: 5,
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('createReview - success & rating recalculations', () => {
    it('should create review for agent and recalculate agent rating and reviewCount', async () => {
      (Agent.findById as jest.Mock).mockResolvedValue({ _id: agentId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        user: userId,
        targetType: 'agent',
        targetId: agentId,
        rating: 5,
      });

      (Review.aggregate as jest.Mock).mockResolvedValue([
        { _id: new Types.ObjectId(agentId), avgRating: 4.8, count: 5 },
      ]);
      (Agent.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const review = await ReviewService.createReview(userId, {
        targetType: 'agent',
        targetId: agentId,
        rating: 5,
        comment: 'Outstanding real estate agent!',
      });

      expect(Review.create).toHaveBeenCalled();
      expect(review).toBeDefined();
      expect(review.rating).toBe(5);
    });

    it('should create review for builder and recalculate builder rating', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({ _id: builderId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        user: userId,
        targetType: 'builder',
        targetId: builderId,
        rating: 4,
      });

      (Review.aggregate as jest.Mock).mockResolvedValue([
        { _id: new Types.ObjectId(builderId), avgRating: 4.2, count: 8 },
      ]);
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const review = await ReviewService.createReview(userId, {
        targetType: 'builder',
        targetId: builderId,
        rating: 4,
      });

      expect(Review.create).toHaveBeenCalled();
      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(builderId) },
        { rating: 4.2, reviewCount: 8 }
      );
      expect(review).toBeDefined();
    });

    it('should create review with project and completedDate for builder', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({ _id: builderId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockImplementation((payload) => Promise.resolve({ _id: reviewId, ...payload }));
      (Review.aggregate as jest.Mock).mockResolvedValue([
        { _id: new Types.ObjectId(builderId), avgRating: 4.5, count: 10 },
      ]);
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const review = await ReviewService.createReview(userId, {
        targetType: 'builder',
        targetId: builderId,
        rating: 5,
        project: 'Prestige High Fields',
        completedDate: 'March 2024',
      });

      expect(Review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          project: 'Prestige High Fields',
          completedDate: 'March 2024',
        })
      );
      expect(review.project).toBe('Prestige High Fields');
      expect(review.completedDate).toBe('March 2024');
      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: new Types.ObjectId(builderId) },
        { rating: 4.5, reviewCount: 10 }
      );
    });

    it('should create review for vendor and recalculate vendor rating and reviewCount', async () => {
      (Vendor.findById as jest.Mock).mockResolvedValue({ _id: vendorId });
      (Review.findOne as jest.Mock).mockResolvedValue(null);
      (Review.create as jest.Mock).mockResolvedValue({
        _id: reviewId,
        user: userId,
        targetType: 'vendor',
        targetId: vendorId,
        rating: 5,
      });

      (Review.aggregate as jest.Mock).mockResolvedValue([
        { _id: new Types.ObjectId(vendorId), avgRating: 4.9, count: 12 },
      ]);
      (Vendor.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const review = await ReviewService.createReview(userId, {
        targetType: 'vendor',
        targetId: vendorId,
        rating: 5,
      });

      expect(Review.create).toHaveBeenCalled();
      expect(review).toBeDefined();
    });
  });

  describe('getReviews', () => {
    it('should return paginated reviews with populated user details', async () => {
      const mockReviews = [
        {
          _id: reviewId,
          rating: 5,
          comment: 'Superb',
          user: { name: 'Alice Buyer', avatar: 'https://example.com/avatar.jpg' },
        },
      ];

      (Review.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              skip: jest.fn().mockReturnValue({
                limit: jest.fn().mockResolvedValue(mockReviews),
              }),
            }),
          }),
        }),
      });
      (Review.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await ReviewService.getReviews({
        targetType: 'agent',
        targetId: agentId,
        page: 1,
        limit: 10,
      });

      expect(result.reviews).toEqual(mockReviews);
      expect(result.meta.total).toBe(1);
      expect(result.meta.totalPages).toBe(1);
    });
  });

  describe('replyToReview', () => {
    it('should throw 404 if review not found', async () => {
      (Review.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ReviewService.replyToReview(reviewId, userId, 'admin', 'Thank you!')
      ).rejects.toThrow(AppError);
    });

    it('should attach official reply to review', async () => {
      const mockReview: any = {
        _id: reviewId,
        targetType: 'agent',
        targetId: agentId,
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(mockReview);
      (Agent.findById as jest.Mock).mockResolvedValue({ _id: agentId, user: userId });

      const result = await ReviewService.replyToReview(reviewId, userId, 'agent', 'Thank you for your feedback!');
      expect(mockReview.reply).toBeDefined();
      expect(mockReview.reply.message).toBe('Thank you for your feedback!');
      expect(mockReview.save).toHaveBeenCalled();
      expect(result).toBe(mockReview);
    });
  });

  describe('updateReview', () => {
    it('should update review with project and completedDate', async () => {
      const mockReview: any = {
        _id: reviewId,
        user: userId,
        targetType: 'builder',
        targetId: builderId,
        save: jest.fn().mockResolvedValue(true),
      };
      (Review.findById as jest.Mock).mockResolvedValue(mockReview);
      (Review.aggregate as jest.Mock).mockResolvedValue([
        { _id: new Types.ObjectId(builderId), avgRating: 4.5, count: 1 },
      ]);
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      await ReviewService.updateReview(reviewId, userId, 'user', {
        project: 'Prestige High Fields Phase 2',
        completedDate: 'June 2025',
      });

      expect(mockReview.project).toBe('Prestige High Fields Phase 2');
      expect(mockReview.completedDate).toBe('June 2025');
      expect(mockReview.save).toHaveBeenCalled();
    });
  });
});

