import { z } from 'zod';

export const createOrderSchema = z.object({
  plan: z.enum(['silver', 'gold', 'platinum']),
  billingCycle: z.enum(['monthly', 'yearly']),
});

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
  plan: z.enum(['silver', 'gold', 'platinum']).default('silver'),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
}));

export const upgradeListingSchema = z.object({
  propertyId: z.string().min(1),
  tier: z.enum(['featured', 'premium']),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type UpgradeListingInput = z.infer<typeof upgradeListingSchema>;
