import { z } from 'zod';

export const createReviewSchema = z.object({
  targetType: z.enum(['property', 'builder', 'vendor', 'agent']),
  targetId: z.string().min(1, 'Target ID is required'),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

export const reviewQuerySchema = z.object({
  targetType: z.enum(['property', 'builder', 'vendor', 'agent']),
  targetId: z.string().min(1, 'Target ID is required'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});


export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ReviewQueryInput = z.infer<typeof reviewQuerySchema>;
