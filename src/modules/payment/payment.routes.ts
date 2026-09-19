import { Router } from 'express';
import {
  createOrderController,
  verifyPaymentController,
  verifyStripePaymentController,
  applyCouponController,
  getActiveCouponsController,
  getTaxInvoiceController,
  downloadTaxInvoicePdfController,
  renewSubscriptionController,
  requestRefundController,
  createUpgradeOrderController,
  verifyUpgradePaymentController,
  upgradeListingTierController,
  getMySubscriptionController,
  getBillingHistoryController,
  cancelSubscriptionController,
  handleWebhookController,
  getPlansController,
  getSubscriptionAnalyticsController,
} from './payment.controller';
import { authenticate, authorize, validateRequest } from '../../middlewares';
import {
  createOrderSchema,
  verifyPaymentSchema,
  verifyStripePaymentSchema,
  upgradeListingSchema,
  verifyUpgradePaymentSchema,
  applyCouponSchema,
  refundRequestSchema,
} from './payment.validator';

const router = Router();

// Public Webhook Handler (Razorpay Server-to-Server HMAC Verified)
router.post('/webhook', handleWebhookController);

// Public Active Coupons List
router.get('/coupons/active', getActiveCouponsController);

// Public Subscription Plans List
router.get('/plans', getPlansController);

// Authenticated User Payment & Subscription Routes
router.use(authenticate);

// 1. Create Checkout Order (Razorpay & Stripe)
router.post(
  '/create-order',
  validateRequest({ body: createOrderSchema }),
  createOrderController
);

// 2. Verify Payment (Razorpay)
router.post(
  '/verify',
  validateRequest({ body: verifyPaymentSchema }),
  verifyPaymentController
);

// 3. Verify Payment (Stripe Fallback)
router.post(
  '/verify-stripe',
  validateRequest({ body: verifyStripePaymentSchema }),
  verifyStripePaymentController
);

// 4. Validate & Apply Promo Discount Coupon
router.post(
  '/apply-coupon',
  validateRequest({ body: applyCouponSchema }),
  applyCouponController
);

// 5. Download / View GST Tax Invoice
router.get('/invoice/:transactionId', getTaxInvoiceController);
router.get('/invoice/:transactionId/pdf', downloadTaxInvoicePdfController);

// 6. Promote / Upgrade Listing Tier (2-Step Verified Checkout)
router.post(
  '/upgrade-listing',
  validateRequest({ body: upgradeListingSchema }),
  createUpgradeOrderController
);
router.post(
  '/upgrade-listing/order',
  validateRequest({ body: upgradeListingSchema }),
  createUpgradeOrderController
);
router.post(
  '/upgrade-listing/verify',
  validateRequest({ body: verifyUpgradePaymentSchema }),
  verifyUpgradePaymentController
);

// 7. Subscription Management
router.get('/subscription', getMySubscriptionController);
router.get('/subscription/my', getMySubscriptionController);
router.get('/subscription/history', getBillingHistoryController);
router.post('/subscription/renew', renewSubscriptionController);
router.post('/subscription/:id/renew', renewSubscriptionController);
router.put('/subscription/:id/cancel', cancelSubscriptionController);

// 8. Refund Management
router.post(
  '/transactions/:id/refund',
  validateRequest({ body: refundRequestSchema }),
  requestRefundController
);

// 9. Admin Platform Subscription & Revenue Analytics
router.get('/admin/analytics', authorize('admin'), getSubscriptionAnalyticsController);

export const paymentRoutes = router;
