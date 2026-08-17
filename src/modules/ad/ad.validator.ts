import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const AD_PLACEMENTS = [
  'hero_banner',
  'search_sidebar',
  'mobile_interstitial',
  'locality_top',
] as const;

export const AD_STATUSES = ['active', 'paused', 'expired'] as const;

export const createAdSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(120),
    placement: z.enum(AD_PLACEMENTS),
    imageUrl: z.string().url('Invalid image URL format'),
    targetUrl: z.string().url('Invalid target URL format'),
    startDate: z.coerce.date().default(() => new Date()),
    endDate: z.coerce.date(),
    tier: z.enum(['standard', 'premium', 'platinum']).default('standard'),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'endDate must be after startDate',
    path: ['endDate'],
  });

export const updateAdSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  placement: z.enum(AD_PLACEMENTS).optional(),
  imageUrl: z.string().url().optional(),
  targetUrl: z.string().url().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  tier: z.enum(['standard', 'premium', 'platinum']).optional(),
});

export const updateAdStatusSchema = z.object({
  status: z.enum(AD_STATUSES),
});

export const activeAdsQuerySchema = z.object({
  placement: z.enum(AD_PLACEMENTS).optional(),
});

export const myAdsQuerySchema = z.object({
  status: z.enum(AD_STATUSES).optional(),
  placement: z.enum(AD_PLACEMENTS).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export const adImpressionBatchSchema = z.object({
  adIds: z
    .array(z.string().regex(OBJECT_ID_REGEX, 'Invalid ad ObjectId format'))
    .min(1, 'At least one ad ID is required')
    .max(50, 'Cannot record more than 50 impressions in one batch'),
});

export type CreateAdInput = z.infer<typeof createAdSchema>;
export type UpdateAdInput = z.infer<typeof updateAdSchema>;
export type UpdateAdStatusInput = z.infer<typeof updateAdStatusSchema>;
export type ActiveAdsQueryInput = z.infer<typeof activeAdsQuerySchema>;
export type MyAdsQueryInput = z.infer<typeof myAdsQuerySchema>;
export type AdImpressionBatchInput = z.infer<typeof adImpressionBatchSchema>;
