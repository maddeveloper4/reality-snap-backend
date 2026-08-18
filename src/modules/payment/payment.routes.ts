import { Router } from 'express';
import {
  createOrderController,
  verifyPaymentController,
  upgradeListingTierController,
  getMySubscriptionController,
  getBillingHistoryController,
  cancelSubscriptionController,
  handleWebhookController,
} from './payment.controller';
import { authenticate, validateRequest } from '../../middlewares';
import {
  createOrderSchema,
  verifyPaymentSchema,
  upgradeListingSchema,
} from './payment.validator';

const router = Router();

// Public Webhook Handler (Razorpay Server-to-Server HMAC Verified)
router.post('/webhook', handleWebhookController);

// Authenticated User Payment & Subscription Routes
router.use(authenticate);


router.post(
  '/create-order',
  validateRequest({ body: createOrderSchema }),
  createOrderController
);

router.post(
  '/verify',
  validateRequest({ body: verifyPaymentSchema }),
  verifyPaymentController
);

router.post(
  '/upgrade-listing',
  validateRequest({ body: upgradeListingSchema }),
  upgradeListingTierController
);

router.get('/subscription', getMySubscriptionController);
router.get('/subscription/my', getMySubscriptionController);
router.get('/subscription/history', getBillingHistoryController);
router.put('/subscription/:id/cancel', cancelSubscriptionController);

export const paymentRoutes = router;
