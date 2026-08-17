import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(2).max(150),
  builder: z.string().min(1, 'Builder ID is required'),
  description: z.string().min(10).max(5000),
  projectType: z.enum(['residential', 'commercial', 'mixed']),
  status: z.enum(['upcoming', 'under_construction', 'ready_to_move']),
  possessionDate: z.coerce.date().optional(),
  reraNumber: z.string().optional(),
  location: z
    .object({
      type: z.literal('Point').default('Point'),
      coordinates: z.tuple([z.number(), z.number()]),
    })
    .optional(),
  address: z.object({
    locality: z.string().min(1),
    city: z.string().min(1),
    state: z.string().min(1),
    pincode: z.string().optional(),
  }),
  amenities: z.array(z.string()).default([]),
  unitConfigurations: z.array(
    z.object({
      name: z.string().min(1),
      minAreaSqFt: z.number().positive(),
      maxAreaSqFt: z.number().positive(),
      minPrice: z.number().positive(),
      maxPrice: z.number().positive(),
    })
  ).default([]),
  media: z
    .array(
      z.object({
        url: z.string().url(),
        caption: z.string().optional(),
        order: z.number().default(0),
      })
    )
    .default([]),
});

export const updateProjectSchema = createProjectSchema.partial();

export const projectQuerySchema = z.object({
  builder: z.string().optional(),
  city: z.string().optional(),
  projectType: z.enum(['residential', 'commercial', 'mixed']).optional(),
  status: z.enum(['upcoming', 'under_construction', 'ready_to_move']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectQueryInput = z.infer<typeof projectQuerySchema>;
