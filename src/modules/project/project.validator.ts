import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const rawProjectSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(150),
  builder: z
    .string()
    .regex(OBJECT_ID_REGEX, 'Invalid builder ObjectId format')
    .optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(5000),
  projectType: z.enum(['residential', 'commercial', 'mixed']),
  propertyType: z.enum(['residential', 'commercial', 'mixed']).optional(),
  status: z.enum(['upcoming', 'under_construction', 'ready_to_move']),
  possessionDate: z.coerce.date().optional(),
  reraNumber: z.string().trim().optional(),
  totalUnits: z.coerce.number().optional(),
  priceRange: z.object({
    min: z.coerce.number().optional(),
    max: z.coerce.number().optional(),
  }).optional(),
  location: z
    .object({
      type: z.literal('Point').default('Point'),
      coordinates: z.tuple([
        z.number().min(-180).max(180), // longitude
        z.number().min(-90).max(90),   // latitude
      ]),
    })
    .optional(),
  address: z.object({
    locality: z.string().min(1, 'Locality is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(1, 'State is required'),
    pincode: z.string().trim().optional(),
  }),
  amenities: z.array(z.string()).default([]),
  unitConfigurations: z
    .array(
      z.object({
        name: z.string().min(1, 'Configuration name is required'),
        minAreaSqFt: z.number().positive('Min area in sqft must be positive'),
        maxAreaSqFt: z.number().positive('Max area in sqft must be positive'),
        minPrice: z.number().positive('Min price must be positive'),
        maxPrice: z.number().positive('Max price must be positive'),
      })
    )
    .default([]),
  media: z
    .array(
      z.object({
        url: z.string().url('Invalid media URL'),
        caption: z.string().optional(),
        order: z.number().default(0),
      })
    )
    .default([]),
  isFeatured: z.boolean().default(false),
});

const normalizeProjectPayload = (val: any) => {
  if (val && typeof val === 'object') {
    const copy = { ...val };
    if (!copy.projectType && copy.propertyType) {
      copy.projectType = copy.propertyType;
    }
    if (copy.priceRange && (!copy.unitConfigurations || copy.unitConfigurations.length === 0)) {
      copy.unitConfigurations = [
        {
          name: 'Standard Unit',
          minAreaSqFt: 1000,
          maxAreaSqFt: 2500,
          minPrice: Number(copy.priceRange.min) || 100000,
          maxPrice: Number(copy.priceRange.max) || 500000,
        },
      ];
    }
    return copy;
  }
  return val;
};

export const createProjectSchema = z.preprocess(normalizeProjectPayload, rawProjectSchema);

export const updateProjectSchema = z.preprocess(normalizeProjectPayload, rawProjectSchema.partial());

export const projectQuerySchema = z.object({
  builder: z.string().regex(OBJECT_ID_REGEX, 'Invalid builder ObjectId format').optional(),
  city: z.string().optional(),
  locality: z.string().optional(),
  projectType: z.enum(['residential', 'commercial', 'mixed']).optional(),
  status: z.enum(['upcoming', 'under_construction', 'ready_to_move']).optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  isFeatured: z
    .preprocess((val) => {
      if (typeof val === 'string') {
        if (val.toLowerCase() === 'true') return true;
        if (val.toLowerCase() === 'false') return false;
      }
      return val;
    }, z.boolean())
    .optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z
    .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'name_asc', 'name_desc', 'featured'])
    .default('newest'),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectQueryInput = z.infer<typeof projectQuerySchema>;

