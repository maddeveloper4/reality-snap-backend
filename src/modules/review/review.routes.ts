import { Router } from 'express';
import {
  createReviewController,
  getReviewsController,
  replyReviewController,
  updateReviewController,
  deleteReviewController,
  markHelpfulController,
} from './review.controller';
import { authenticate, optionalAuth, validateRequest } from '../../middlewares';
import {
  createReviewSchema,
  updateReviewSchema,
  replyReviewSchema,
  reviewQuerySchema,
} from './review.validator';

const router = Router();

router.get('/', validateRequest({ query: reviewQuerySchema }), getReviewsController);

router.post(
  '/',
  optionalAuth,
  validateRequest({ body: createReviewSchema }),
  createReviewController
);

router.patch(
  '/:id',
  authenticate,
  validateRequest({ body: updateReviewSchema }),
  updateReviewController
);

router.put(
  '/:id',
  authenticate,
  validateRequest({ body: updateReviewSchema }),
  updateReviewController
);

router.delete('/:id', authenticate, deleteReviewController);

router.post(
  '/:id/reply',
  authenticate,
  validateRequest({ body: replyReviewSchema }),
  replyReviewController
);

router.post(
  '/:id/helpful',
  authenticate,
  markHelpfulController
);

export const reviewRoutes = router;

