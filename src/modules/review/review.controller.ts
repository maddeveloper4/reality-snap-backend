import { Request, Response } from 'express';
import { ReviewService } from './review.service';
import { AppError, sendSuccess, asyncHandler } from '../../utils';

export const createReviewController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user && (!req.body.reviewerName || !req.body.reviewerEmail)) {
    throw new AppError('Authentication required or guest details (reviewerName, reviewerEmail) must be provided', 401);
  }
  const review = await ReviewService.createReview(req.user?.id, req.body);
  return sendSuccess(res, 201, 'Review submitted successfully', review);
});

export const getReviewsController = asyncHandler(async (req: Request, res: Response) => {
  const { reviews, meta } = await ReviewService.getReviews(req.query as any);
  return sendSuccess(res, 200, 'Reviews retrieved', reviews, meta);
});

export const replyReviewController = asyncHandler(async (req: Request, res: Response) => {
  const review = await ReviewService.replyToReview(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body.message
  );
  return sendSuccess(res, 200, 'Reply posted successfully', review);
});

export const updateReviewController = asyncHandler(async (req: Request, res: Response) => {
  const review = await ReviewService.updateReview(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 200, 'Review updated successfully', review);
});

export const deleteReviewController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ReviewService.deleteReview(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  return sendSuccess(res, 200, result.message);
});

export const markHelpfulController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ReviewService.markHelpful(req.params.id, req.user!.id);
  return sendSuccess(res, 200, result.message, result);
});

