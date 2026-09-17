import { z } from 'zod';

export const createReviewSchema = z.object({
  targetType: z.enum(['property', 'project', 'builder', 'vendor', 'agent']),
  targetId: z.string().min(1, 'Target ID is required'),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(150).optional(),
  comment: z.string().max(2000).optional(),
  reviewerName: z.string().trim().min(2, 'Reviewer name must be at least 2 characters').max(100).optional(),
  reviewerEmail: z.string().trim().email('Invalid reviewer email address').optional(),
  project: z.string().trim().max(200).optional(),
  completedDate: z.string().trim().optional(),
  photos: z.array(z.string().url()).optional(),
  isVerifiedBuyer: z.boolean().optional(),
});

export const replyReviewSchema = z.object({
  message: z.string().min(2, 'Reply message must be at least 2 characters').max(2000),
});

export const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().trim().min(2).max(150).optional(),
  comment: z.string().max(2000).optional(),
  project: z.string().trim().max(200).optional(),
  completedDate: z.string().trim().optional(),
  photos: z.array(z.string().url()).optional(),
});

export const reviewQuerySchema = z.object({
  targetType: z.enum(['property', 'project', 'builder', 'vendor', 'agent'], {
    required_error: 'targetType is required',
    invalid_type_error: 'Invalid targetType',
  }),
  targetId: z.string({
    required_error: 'targetId is required',
  }).min(1, 'targetId is required'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
export type ReplyReviewInput = z.infer<typeof replyReviewSchema>;
export type ReviewQueryInput = z.infer<typeof reviewQuerySchema>;
