import { z } from 'zod';

export const createBuilderSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(150),
  logo: z.string().url().optional(),
  description: z.string().max(4000).optional(),
  establishedYear: z.number().min(1800).max(2100).optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  website: z.string().url().optional(),
  city: z.string().min(1, 'City is required'),
});

export const updateBuilderSchema = createBuilderSchema.partial();

export const verifyBuilderSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const builderQuerySchema = z.object({
  city: z.string().optional(),
  search: z.string().optional(),
  isVerified: z.coerce.boolean().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateBuilderInput = z.infer<typeof createBuilderSchema>;
export type UpdateBuilderInput = z.infer<typeof updateBuilderSchema>;
export type VerifyBuilderInput = z.infer<typeof verifyBuilderSchema>;
export type BuilderQueryInput = z.infer<typeof builderQuerySchema>;
