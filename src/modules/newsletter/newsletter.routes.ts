import { Router } from 'express';
import {
  subscribeNewsletterController,
  unsubscribeNewsletterController,
  getSubscribersController,
} from './newsletter.controller';
import { authenticate, authorize, validateRequest, writeRateLimiter } from '../../middlewares';
import {
  subscribeNewsletterSchema,
  unsubscribeNewsletterSchema,
  newsletterQuerySchema,
} from './newsletter.validator';

const router = Router();

// Public subscribe / unsubscribe
router.post(
  '/subscribe',
  writeRateLimiter,
  validateRequest({ body: subscribeNewsletterSchema }),
  subscribeNewsletterController
);

router.post(
  '/unsubscribe',
  writeRateLimiter,
  validateRequest({ body: unsubscribeNewsletterSchema }),
  unsubscribeNewsletterController
);

// Admin get subscribers list
router.get(
  '/subscribers',
  authenticate,
  authorize('admin'),
  validateRequest({ query: newsletterQuerySchema }),
  getSubscribersController
);

export const newsletterRoutes = router;
