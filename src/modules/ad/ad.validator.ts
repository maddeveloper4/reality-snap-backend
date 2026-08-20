import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const AD_PLACEMENTS = [
  'hero_banner',
  'search_sidebar',
  'mobile_interstitial',
  'locality_top',
  'sponsored_feed',
] as const;

export const AD_STATUSES = ['active', 'paused', 'expired'] as const;
export const SPONSORED_TYPES = ['banner', 'property', 'project', 'builder'] as const;

export const adCreativeItemSchema = z.object({
  title: z.string().min(2, 'Creative title is required'),
  imageUrl: z.string().url('Invalid creative image URL format'),
  targetUrl: z.string().url('Invalid creative target URL format'),
  weight: z.number().min(1).max(100).default(1),
  tag: z.string().optional(),
});

export const createAdSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(120),
    placement: z.enum(AD_PLACEMENTS),
    imageUrl: z.string().url('Invalid image URL format'),
    targetUrl: z.string().url('Invalid target URL format'),
    creatives: z.array(adCreativeItemSchema).default([]),
    isABTestEnabled: z.boolean().default(false),
    property: z.string().regex(OBJECT_ID_REGEX, 'Invalid property ObjectId format').optional(),
    project: z.string().regex(OBJECT_ID_REGEX, 'Invalid project ObjectId format').optional(),
    builder: z.string().regex(OBJECT_ID_REGEX, 'Invalid builder ObjectId format').optional(),
    sponsoredType: z.enum(SPONSORED_TYPES).default('banner'),
    targetCities: z.array(z.string()).default([]),
    targetLocalities: z.array(z.string()).default([]),
    targetPropertyTypes: z.array(z.string()).default([]),
    budget: z
      .object({
        totalBudget: z.number().min(0).optional(),
        dailyBudget: z.number().min(0).optional(),
        costPerClick: z.number().min(0).optional(),
        costPerImpression: z.number().min(0).optional(),
      })
      .optional(),
    priority: z.number().min(1).max(10).default(1),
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
  isABTestEnabled: z.boolean().optional(),
  property: z.string().regex(OBJECT_ID_REGEX).optional().nullable(),
  project: z.string().regex(OBJECT_ID_REGEX).optional().nullable(),
  builder: z.string().regex(OBJECT_ID_REGEX).optional().nullable(),
  sponsoredType: z.enum(SPONSORED_TYPES).optional(),
  targetCities: z.array(z.string()).optional(),
  targetLocalities: z.array(z.string()).optional(),
  targetPropertyTypes: z.array(z.string()).optional(),
  budget: z
    .object({
      totalBudget: z.number().min(0).optional(),
      dailyBudget: z.number().min(0).optional(),
      costPerClick: z.number().min(0).optional(),
      costPerImpression: z.number().min(0).optional(),
    })
    .optional(),
  priority: z.number().min(1).max(10).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  tier: z.enum(['standard', 'premium', 'platinum']).optional(),
});

export const addCreativeSchema = z.object({
  title: z.string().min(2, 'Creative title is required'),
  imageUrl: z.string().url('Invalid creative image URL format'),
  targetUrl: z.string().url('Invalid creative target URL format'),
  weight: z.number().min(1).max(100).default(1),
  tag: z.string().optional(),
});

export const updateCreativeSchema = addCreativeSchema.partial();

export const updateAdStatusSchema = z.object({
  status: z.enum(AD_STATUSES),
});

export const activeAdsQuerySchema = z.object({
  placement: z.enum(AD_PLACEMENTS).optional(),
  city: z.string().optional(),
  locality: z.string().optional(),
  propertyType: z.string().optional(),
  sponsoredType: z.enum(SPONSORED_TYPES).optional(),
});

export const sponsoredListingsQuerySchema = z.object({
  type: z.enum(['property', 'project', 'builder']).default('property'),
  city: z.string().optional(),
  locality: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(10),
});

export const myAdsQuerySchema = z.object({
  status: z.enum(AD_STATUSES).optional(),
  placement: z.enum(AD_PLACEMENTS).optional(),
  sponsoredType: z.enum(SPONSORED_TYPES).optional(),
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
export type AddCreativeInput = z.infer<typeof addCreativeSchema>;
export type UpdateCreativeInput = z.infer<typeof updateCreativeSchema>;
export type UpdateAdStatusInput = z.infer<typeof updateAdStatusSchema>;
export type ActiveAdsQueryInput = z.infer<typeof activeAdsQuerySchema>;
export type SponsoredListingsQueryInput = {
  type?: 'property' | 'project' | 'builder';
  city?: string;
  locality?: string;
  limit?: number;
};
export type MyAdsQueryInput = z.infer<typeof myAdsQuerySchema>;
export type AdImpressionBatchInput = z.infer<typeof adImpressionBatchSchema>;
