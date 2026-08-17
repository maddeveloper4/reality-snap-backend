import { Router } from 'express';
import { createReviewController, getReviewsController } from './review.controller';
import { authenticate, validateRequest } from '../../middlewares';
import { createReviewSchema, reviewQuerySchema } from './review.validator';

const router = Router();

router.get('/', validateRequest({ query: reviewQuerySchema }), getReviewsController);

router.post(
  '/',
  authenticate,
  validateRequest({ body: createReviewSchema }),
  createReviewController
);

export const reviewRoutes = router;
