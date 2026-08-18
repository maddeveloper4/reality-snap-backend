import { z } from 'zod';

export const globalSearchSchema = z.object({
  q: z.string().min(1, 'Search query string is required'),
  type: z.enum(['properties', 'projects', 'builders', 'vendors', 'agents']).optional(),
});

export const autocompleteQuerySchema = z.object({
  q: z.string().min(2, 'Search query must be at least 2 characters'),
});

export const propertyCompareSchema = z.object({
  propertyIds: z.array(z.string()).min(2, 'At least 2 property IDs are required to compare').max(4, 'Maximum 4 properties can be compared'),
});

export const createSavedSearchSchema = z.object({
  title: z.string().min(2, 'Title is required'),
  filters: z.record(z.any()).default({}),
  notifyEmail: z.boolean().default(true),
  frequency: z.enum(['daily', 'weekly', 'instant']).default('daily'),
});

export const updateSavedSearchSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').optional(),
  filters: z.record(z.any()).optional(),
  notifyEmail: z.boolean().optional(),
  frequency: z.enum(['daily', 'weekly', 'instant']).optional(),
});

