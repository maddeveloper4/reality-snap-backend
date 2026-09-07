import { z } from 'zod';

export const globalSearchSchema = z.object({
  q: z.string().min(1, 'Search query string is required'),
  type: z.enum(['properties', 'projects', 'builders', 'vendors', 'agents']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const autocompleteQuerySchema = z.object({
  q: z.string().min(2, 'Search query must be at least 2 characters'),
});

export const getNearbyPlacesSchema = z.object({
  lat: z.string().refine((val) => !isNaN(parseFloat(val)), { message: "Invalid latitude" }),
  lng: z.string().refine((val) => !isNaN(parseFloat(val)), { message: "Invalid longitude" }),
  radius: z.string().optional().refine((val) => !val || !isNaN(parseInt(val)), { message: "Invalid radius" }),
});

export const propertyCompareSchema = z.object({
  propertyIds: z.array(z.string()).min(2, 'At least 2 property IDs are required to compare').max(4, 'Maximum 4 properties can be compared'),
});

export const createSavedSearchSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    const copy = { ...val };
    if (copy.alertEnabled !== undefined && copy.notifyEmail === undefined) {
      copy.notifyEmail = Boolean(copy.alertEnabled);
    }
    if (copy.alertFrequency && !copy.frequency) {
      copy.frequency = copy.alertFrequency;
    }
    if (!copy.filters && copy.query) {
      copy.filters = copy.query;
    }
    return copy;
  }
  return val;
}, z.object({
  title: z.string().min(1, 'Title is required'),
  filters: z.record(z.any()).default({}),
  notifyEmail: z.boolean().default(true),
  frequency: z.enum(['daily', 'weekly', 'instant']).default('daily'),
}));

export const updateSavedSearchSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    const copy = { ...val };
    if (copy.alertEnabled !== undefined && copy.notifyEmail === undefined) {
      copy.notifyEmail = Boolean(copy.alertEnabled);
    }
    if (copy.alertFrequency && !copy.frequency) {
      copy.frequency = copy.alertFrequency;
    }
    if (!copy.filters && copy.query) {
      copy.filters = copy.query;
    }
    return copy;
  }
  return val;
}, z.object({
  title: z.string().min(1, 'Title must be at least 1 character').optional(),
  filters: z.record(z.any()).optional(),
  notifyEmail: z.boolean().optional(),
  frequency: z.enum(['daily', 'weekly', 'instant']).optional(),
}));


