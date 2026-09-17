import { z } from 'zod';

export const createBuilderSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(150),
  logo: z.string().url().or(z.string().regex(/^\/?uploads\//)).optional().or(z.literal('')),
  coverImage: z.string().url().or(z.string().regex(/^\/?uploads\//)).optional().or(z.literal('')),
  description: z.string().max(4000).optional(),
  establishedYear: z.number().min(1800).max(2100).optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  website: z.string().url().optional(),
  city: z.string().min(1, 'City is required'),
  happyCustomers: z.coerce.number().min(0).optional(),
  services: z.array(z.string()).optional(),
  reviewCount: z.number().int().min(0).optional(),
});

export const updateBuilderSchema = createBuilderSchema.partial();

export const verifyBuilderSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const builderQuerySchema = z.object({
  city: z.string().optional(),
  search: z.string().optional(),
  isVerified: z.coerce.boolean().optional(),
  sort: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export const addBuilderAwardSchema = z.object({
  title: z.string().min(2, 'Award title must be at least 2 characters'),
  issuedBy: z.string().min(2, 'Issuing authority must be at least 2 characters'),
  year: z.number().min(1950).max(2100),
  category: z
    .enum(['architecture', 'sustainability', 'delivery_excellence', 'luxury', 'affordable_housing', 'other'])
    .default('other'),
  certificateUrl: z.string().url().optional(),
});

export const verifyBuilderAwardSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const addBuilderAccreditationSchema = z.object({
  name: z.string().min(2, 'Accreditation name must be at least 2 characters'),
  body: z.string().min(2, 'Issuing body must be at least 2 characters'),
  certificateUrl: z.string().url().optional(),
  validUntil: z.coerce.date().optional(),
});

export const verifyBuilderAccreditationSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const builderPortfolioItemSchema = z.object({
  title: z.string().min(2, 'Project title must be at least 2 characters'),
  description: z.string().optional(),
  images: z.array(z.string()).default([]),
  videoUrls: z.array(z.string()).default([]),
  virtualTourUrl: z.string().url().optional().or(z.literal('')),
  completionYear: z.coerce.number().min(1950).max(2100).optional(),
  location: z.string().optional(),
});

export type CreateBuilderInput = z.infer<typeof createBuilderSchema>;
export type UpdateBuilderInput = z.infer<typeof updateBuilderSchema>;
export type VerifyBuilderInput = z.infer<typeof verifyBuilderSchema>;
export type BuilderPortfolioItemInput = z.infer<typeof builderPortfolioItemSchema>;

export type BuilderQueryInput = z.infer<typeof builderQuerySchema>;
export type AddBuilderAwardInput = z.infer<typeof addBuilderAwardSchema>;
export type VerifyBuilderAwardInput = z.infer<typeof verifyBuilderAwardSchema>;
export type AddBuilderAccreditationInput = z.infer<typeof addBuilderAccreditationSchema>;
export type VerifyBuilderAccreditationInput = z.infer<typeof verifyBuilderAccreditationSchema>;

