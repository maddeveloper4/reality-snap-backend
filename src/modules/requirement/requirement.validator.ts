import { z } from 'zod';

export const createRequirementSchema = z.object({
  purpose: z.enum(['buy', 'rent', 'sell']).optional(),
  propertyType: z.string().min(1, 'Property type is required'),
  budgetMin: z.coerce.number().min(0).optional(),
  budgetMax: z.coerce.number().min(0).optional(),
  city: z.string().min(1, 'City is required'),
  localities: z.array(z.string()).optional(),
  bedrooms: z.coerce.number().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),
  description: z.string().max(2000).optional(),
  guestName: z.string().optional(),
  guestEmail: z.string().email().optional(),
  guestPhone: z.string().optional(),
});

export const updateRequirementSchema = createRequirementSchema.partial().extend({
  status: z.enum(['open', 'fulfilled', 'closed']).optional(),
});

export const requirementQuerySchema = z.object({
  purpose: z.enum(['buy', 'rent', 'sell']).optional(),
  propertyType: z.string().optional(),
  city: z.string().optional(),
  locality: z.string().optional(),
  minBudget: z.coerce.number().min(0).optional(),
  maxBudget: z.coerce.number().min(0).optional(),
  bedrooms: z.coerce.number().min(0).optional(),
  status: z.enum(['open', 'fulfilled', 'closed']).optional().default('open'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateRequirementInput = z.infer<typeof createRequirementSchema>;
export type UpdateRequirementInput = z.infer<typeof updateRequirementSchema>;
export type RequirementQueryInput = z.infer<typeof requirementQuerySchema>;
