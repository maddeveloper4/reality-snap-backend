import { z } from 'zod';

export const createOrderSchema = z.object({
  plan: z.enum(['silver', 'gold', 'platinum']),
  billingCycle: z.enum(['monthly', 'yearly']),
});

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  plan: z.enum(['silver', 'gold', 'platinum']),
  billingCycle: z.enum(['monthly', 'yearly']),
});

export const upgradeListingSchema = z.object({
  propertyId: z.string().min(1),
  tier: z.enum(['featured', 'premium']),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type UpgradeListingInput = z.infer<typeof upgradeListingSchema>;
