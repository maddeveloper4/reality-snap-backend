import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const targetTypeEnum = z.enum(['builder', 'agent', 'property', 'vendor']);

const categoryEnum = z.enum([
  'construction_quality',
  'possession_timeline',
  'pricing_and_payment_plans',
  'legal_rera_approvals',
  'amenities_and_specifications',
  'maintenance_charges',
  'market_valuation_and_trends',
  'legal_and_documentation',
  'home_loans_and_financing',
  'neighborhood_and_connectivity',
  'brokerage_and_terms',
  'general',
]);

const statusEnum = z.enum(['open', 'answered', 'closed']);

export const createQuestionSchema = z.object({
  targetType: targetTypeEnum,
  targetId: z.string().regex(objectIdRegex, 'Invalid targetId format'),
  project: z.string().regex(objectIdRegex, 'Invalid projectId format').optional(),
  property: z.string().regex(objectIdRegex, 'Invalid propertyId format').optional(),
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters')
    .max(250, 'Title cannot exceed 250 characters')
    .trim(),
  content: z
    .string()
    .min(10, 'Question content must be at least 10 characters')
    .max(5000, 'Content cannot exceed 5000 characters')
    .trim(),
  category: categoryEnum.optional().default('general'),
  isPrivate: z.boolean().optional().default(false),
  tags: z.array(z.string().trim().max(50)).max(10).optional(),
});

export const updateQuestionSchema = z.object({
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters')
    .max(250, 'Title cannot exceed 250 characters')
    .trim()
    .optional(),
  content: z
    .string()
    .min(10, 'Question content must be at least 10 characters')
    .max(5000, 'Content cannot exceed 5000 characters')
    .trim()
    .optional(),
  category: categoryEnum.optional(),
  isPrivate: z.boolean().optional(),
  tags: z.array(z.string().trim().max(50)).max(10).optional(),
});

export const questionQuerySchema = z.object({
  targetType: targetTypeEnum.optional(),
  targetId: z.string().regex(objectIdRegex, 'Invalid targetId format').optional(),
  category: categoryEnum.optional(),
  status: statusEnum.optional(),
  isPinned: z
    .preprocess((val) => {
      if (val === 'true') return true;
      if (val === 'false') return false;
      return val;
    }, z.boolean())
    .optional(),
  search: z.string().trim().optional(),
  sortBy: z.enum(['recent', 'helpful', 'unanswered', 'answers']).optional().default('recent'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export const createAnswerSchema = z.object({
  content: z
    .string()
    .min(5, 'Answer content must be at least 5 characters')
    .max(5000, 'Content cannot exceed 5000 characters')
    .trim(),
});

export const updateAnswerSchema = z.object({
  content: z
    .string()
    .min(5, 'Answer content must be at least 5 characters')
    .max(5000, 'Content cannot exceed 5000 characters')
    .trim(),
});

export const pinQuestionSchema = z.object({
  isPinned: z.boolean(),
});

export const updateQAStatusSchema = z.object({
  status: statusEnum,
});

export const reportQASchema = z.object({
  reason: z
    .string()
    .min(3, 'Reason must be at least 3 characters')
    .max(500, 'Reason cannot exceed 500 characters')
    .trim(),
});

export const qaStatsParamsSchema = z.object({
  targetType: targetTypeEnum,
  targetId: z.string().regex(objectIdRegex, 'Invalid targetId format'),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type QuestionQueryInput = z.infer<typeof questionQuerySchema>;
export type CreateAnswerInput = z.infer<typeof createAnswerSchema>;
export type UpdateAnswerInput = z.infer<typeof updateAnswerSchema>;
export type PinQuestionInput = z.infer<typeof pinQuestionSchema>;
export type UpdateQAStatusInput = z.infer<typeof updateQAStatusSchema>;
export type ReportQAInput = z.infer<typeof reportQASchema>;
export type QAStatsParamsInput = z.infer<typeof qaStatsParamsSchema>;
