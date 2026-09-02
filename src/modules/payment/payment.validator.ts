import { z } from 'zod';

export const createOrderSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    const copy = { ...val };
    if (!copy.plan && copy.planId && typeof copy.planId === 'string') {
      copy.plan = copy.planId.toLowerCase();
    } else if (copy.plan && typeof copy.plan === 'string') {
      copy.plan = copy.plan.toLowerCase();
    }
    if (!copy.billingCycle) {
      copy.billingCycle = 'monthly';
    }
    if (!copy.gateway) {
      copy.gateway = 'razorpay';
    }
    return copy;
  }
  return val;
}, z.object({
  plan: z.enum(['silver', 'gold', 'platinum']),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
  gateway: z.enum(['razorpay', 'stripe']).default('razorpay').optional(),
  couponCode: z.string().optional(),
  state: z.string().default('Telangana').optional(),
}));

export const verifyPaymentSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    const copy = { ...val };
    if (!copy.razorpayOrderId && copy.razorpay_order_id) {
      copy.razorpayOrderId = copy.razorpay_order_id;
    }
    if (!copy.razorpayPaymentId && copy.razorpay_payment_id) {
      copy.razorpayPaymentId = copy.razorpay_payment_id;
    }
    if (!copy.razorpaySignature && copy.razorpay_signature) {
      copy.razorpaySignature = copy.razorpay_signature;
    }
    if (!copy.billingCycle) {
      copy.billingCycle = 'monthly';
    }
    if (!copy.plan) {
      copy.plan = 'silver';
    }
    return copy;
  }
  return val;
}, z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  plan: z.enum(['silver', 'gold', 'platinum']).default('silver').optional(),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly').optional(),
  couponCode: z.string().optional(),
  state: z.string().default('Telangana').optional(),
}));

export const verifyStripePaymentSchema = z.object({
  paymentIntentId: z.string().min(1, 'Stripe PaymentIntent ID is required'),
  plan: z.enum(['silver', 'gold', 'platinum']),
  billingCycle: z.enum(['monthly', 'yearly']),
  couponCode: z.string().optional(),
  state: z.string().default('Telangana').optional(),
});

export const upgradeListingSchema = z.object({
  propertyId: z.string().min(1),
  tier: z.enum(['featured', 'premium']),
});

export const verifyUpgradePaymentSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    const copy = { ...val };
    if (!copy.razorpayOrderId && copy.razorpay_order_id) {
      copy.razorpayOrderId = copy.razorpay_order_id;
    }
    if (!copy.razorpayPaymentId && copy.razorpay_payment_id) {
      copy.razorpayPaymentId = copy.razorpay_payment_id;
    }
    if (!copy.razorpaySignature && copy.razorpay_signature) {
      copy.razorpaySignature = copy.razorpay_signature;
    }
    return copy;
  }
  return val;
}, z.object({
  propertyId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  tier: z.enum(['featured', 'premium']).default('featured').optional(),
}));

export const applyCouponSchema = z.object({
  couponCode: z.string().min(3, 'Coupon code is required'),
  plan: z.enum(['silver', 'gold', 'platinum']),
  billingCycle: z.enum(['monthly', 'yearly']),
});

export const refundRequestSchema = z.object({
  reason: z.string().min(5, 'Please provide a detailed refund reason (min 5 chars)').max(500),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type VerifyStripePaymentInput = z.infer<typeof verifyStripePaymentSchema>;
export type UpgradeListingInput = z.infer<typeof upgradeListingSchema>;
export type VerifyUpgradePaymentInput = z.infer<typeof verifyUpgradePaymentSchema>;
export type ApplyCouponInput = z.infer<typeof applyCouponSchema>;
export type RefundRequestInput = z.infer<typeof refundRequestSchema>;

