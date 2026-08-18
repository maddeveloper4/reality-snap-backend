import { Router } from 'express';
import {
  createReviewController,
  getReviewsController,
  replyReviewController,
} from './review.controller';
import { authenticate, validateRequest } from '../../middlewares';
import {
  createReviewSchema,
  replyReviewSchema,
  reviewQuerySchema,
} from './review.validator';

const router = Router();

router.get('/', validateRequest({ query: reviewQuerySchema }), getReviewsController);

router.post(
  '/',
  authenticate,
  validateRequest({ body: createReviewSchema }),
  createReviewController
);

router.post(
  '/:id/reply',
  authenticate,
  validateRequest({ body: replyReviewSchema }),
  replyReviewController
);

export const reviewRoutes = router;
