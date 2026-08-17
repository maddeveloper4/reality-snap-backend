import { z } from 'zod';

export const subscribeNewsletterSchema = z.object({
  email: z.string().email('Invalid email address'),
  preferences: z.array(z.string()).default(['magazine', 'market_updates']),
});

export const unsubscribeNewsletterSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const newsletterQuerySchema = z.object({
  status: z.enum(['subscribed', 'unsubscribed']).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export type SubscribeNewsletterInput = z.infer<typeof subscribeNewsletterSchema>;
export type UnsubscribeNewsletterInput = z.infer<typeof unsubscribeNewsletterSchema>;
export type NewsletterQueryInput = z.infer<typeof newsletterQuerySchema>;
