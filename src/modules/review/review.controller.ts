import { Request, Response } from 'express';
import { ReviewService } from './review.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const createReviewController = asyncHandler(async (req: Request, res: Response) => {
  const review = await ReviewService.createReview(req.user!.id, req.body);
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
