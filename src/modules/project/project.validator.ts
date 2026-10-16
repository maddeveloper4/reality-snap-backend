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
  reraDetails: z
    .object({
      reraNumber: z.string().trim().optional(),
      reraState: z.string().trim().optional(),
      reraValidTill: z.coerce.date().optional(),
      reraApproved: z.boolean().default(false).optional(),
      reraRegistrationUrl: z.string().url('Invalid RERA registration URL').optional().or(z.literal('')),
    })
    .optional(),
  totalUnits: z.coerce.number().min(0).optional(),
  availableUnits: z.coerce.number().min(0).optional(),
  priceRange: z
    .object({
      min: z.coerce.number().min(0).optional(),
      max: z.coerce.number().min(0).optional(),
    })
    .optional(),
  location: z
    .object({
      type: z.literal('Point').default('Point'),
      coordinates: z.tuple([
        z.number().min(-180).max(180), // longitude
        z.number().min(-90).max(90),   // latitude
      ]),
    })
    .optional(),
  parcelPolygon: z
    .object({
      type: z.literal('Polygon').default('Polygon'),
      coordinates: z.array(
        z.array(
          z.tuple([
            z.number().min(-180).max(180),
            z.number().min(-90).max(90),
          ])
        ).min(4, 'A valid closed polygon ring requires at least 4 coordinate pairs (first and last matching)')
      ).min(1, 'At least one polygon boundary ring is required'),
    })
    .optional(),
  parcelAreaSqm: z.coerce.number().min(0).optional(),
  parcelAreaSqFt: z.coerce.number().min(0).optional(),
  address: z.object({
    line1: z.string().trim().optional(),
    street: z.string().trim().optional(),
    locality: z.string().min(1, 'Locality is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(1, 'State is required'),
    pincode: z.string().trim().optional(),
    country: z.string().trim().default('India').optional(),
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
        carpetAreaSqFt: z.number().positive().optional(),
        superBuiltUpAreaSqFt: z.number().positive().optional(),
        bedrooms: z.number().min(0).optional(),
        bathrooms: z.number().min(0).optional(),
        availableUnits: z.number().min(0).optional(),
      })
    )
    .default([]),
  floorPlans: z
    .array(
      z.object({
        configurationName: z.string().min(1, 'Configuration name is required'),
        superBuiltUpAreaSqFt: z.number().positive().optional(),
        carpetAreaSqFt: z.number().positive().optional(),
        bedrooms: z.number().min(0).optional(),
        bathrooms: z.number().min(0).optional(),
        floorPlanImage: z.string().min(1, 'Floor plan image URL is required'),
        startingPrice: z.number().positive().optional(),
        description: z.string().optional(),
      })
    )
    .default([]),
  milestones: z
    .array(
      z.object({
        title: z.string().min(1, 'Milestone title is required'),
        description: z.string().optional(),
        targetDate: z.coerce.date(),
        completionDate: z.coerce.date().optional(),
        status: z.enum(['completed', 'in_progress', 'pending']).default('pending'),
        order: z.number().default(0),
        mediaUrl: z.string().optional(),
      })
    )
    .default([]),
  bankPartners: z
    .array(
      z.object({
        name: z.string().min(1, 'Bank name is required'),
        logoUrl: z.string().optional(),
        maxLoanPercentage: z.number().min(0).max(100).optional(),
        startingRoi: z.number().min(0).optional(),
        preApproved: z.boolean().default(true).optional(),
        contactPerson: z.string().optional(),
        contactPhone: z.string().optional(),
      })
    )
    .default([]),
  specifications: z
    .object({
      structure: z.string().optional(),
      flooring: z.string().optional(),
      doorsWindows: z.string().optional(),
      electrical: z.string().optional(),
      kitchen: z.string().optional(),
      sanitary: z.string().optional(),
      painting: z.string().optional(),
    })
    .optional(),
  documents: z
    .array(
      z.object({
        name: z.string().min(1, 'Document name is required'),
        url: z.string().min(1, 'Document URL is required'),
        fileType: z.string().default('pdf'),
        fileSize: z.number().optional(),
        category: z.enum(['brochure', 'floor_plan', 'rera_certificate', 'approval', 'master_plan', 'other']).default('brochure'),
      })
    )
    .default([]),
  media: z
    .array(
      z.object({
        url: z.string().min(1, 'Media URL is required'),
        caption: z.string().optional(),
        order: z.number().default(0),
        tag: z.string().optional(),
      })
    )
    .default([]),
  virtualTourUrl: z.string().url('Invalid virtual tour URL').optional().or(z.literal('')),
  videoWalkthroughUrl: z.string().url('Invalid video walkthrough URL').optional().or(z.literal('')),
  masterPlanUrl: z.string().url('Invalid master plan URL').optional().or(z.literal('')),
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
  q: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z
    .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'name_asc', 'name_desc', 'featured'])
    .default('newest'),
});

export const addMilestoneSchema = z.object({
  title: z.string().min(1, 'Milestone title is required'),
  description: z.string().optional(),
  targetDate: z.coerce.date(),
  completionDate: z.coerce.date().optional(),
  status: z.enum(['completed', 'in_progress', 'pending']).default('pending'),
  order: z.number().default(0),
  mediaUrl: z.string().optional(),
});

export const updateMilestoneSchema = addMilestoneSchema.partial();

export const addFloorPlanSchema = z.object({
  configurationName: z.string().min(1, 'Configuration name is required'),
  superBuiltUpAreaSqFt: z.number().positive().optional(),
  carpetAreaSqFt: z.number().positive().optional(),
  bedrooms: z.number().min(0).optional(),
  bathrooms: z.number().min(0).optional(),
  floorPlanImage: z.string().min(1, 'Floor plan image URL is required'),
  startingPrice: z.number().positive().optional(),
  description: z.string().optional(),
});

export const addBankPartnerSchema = z.object({
  name: z.string().min(1, 'Bank name is required'),
  logoUrl: z.string().optional(),
  maxLoanPercentage: z.number().min(0).max(100).optional(),
  startingRoi: z.number().min(0).optional(),
  preApproved: z.boolean().default(true).optional(),
  contactPerson: z.string().optional(),
  contactPhone: z.string().optional(),
});

export const addDocumentSchema = z.object({
  name: z.string().min(1, 'Document name is required'),
  url: z.string().min(1, 'Document URL is required'),
  fileType: z.string().default('pdf'),
  fileSize: z.number().optional(),
  category: z.enum(['brochure', 'floor_plan', 'rera_certificate', 'approval', 'master_plan', 'other']).default('brochure'),
});

export const bookSiteVisitSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(7, 'Phone number must be at least 7 digits'),
  preferredDate: z.coerce.date(),
  preferredTimeSlot: z.string().min(1, 'Preferred time slot is required (e.g. 10:00 AM - 12:00 PM)'),
  attendeesCount: z.coerce.number().min(1).default(1).optional(),
  notes: z.string().optional(),
});

export const updateSiteVisitStatusSchema = z.object({
  status: z.enum(['scheduled', 'completed', 'cancelled', 'no_show']),
});

export const compareProjectsSchema = z.object({
  projectIds: z
    .array(z.string().min(1))
    .min(2, 'At least 2 projects are required for comparison')
    .max(4, 'You can compare at most 4 projects simultaneously'),
});

export const projectPolygonSearchSchema = z.object({
  polygon: z
    .array(
      z.tuple([
        z.number().min(-180).max(180),
        z.number().min(-90).max(90),
      ])
    )
    .min(4, 'Polygon must contain at least 4 coordinate pairs (first and last matching)'),
  projectType: z.enum(['residential', 'commercial', 'mixed']).optional(),
  status: z.enum(['upcoming', 'under_construction', 'ready_to_move']).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectQueryInput = z.infer<typeof projectQuerySchema>;
export type AddMilestoneInput = z.infer<typeof addMilestoneSchema>;
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneSchema>;
export type AddFloorPlanInput = z.infer<typeof addFloorPlanSchema>;
export type AddBankPartnerInput = z.infer<typeof addBankPartnerSchema>;
export type AddDocumentInput = z.infer<typeof addDocumentSchema>;
export type BookSiteVisitInput = z.infer<typeof bookSiteVisitSchema>;
export type UpdateSiteVisitStatusInput = z.infer<typeof updateSiteVisitStatusSchema>;
export type CompareProjectsInput = z.infer<typeof compareProjectsSchema>;
export type ProjectPolygonSearchInput = z.infer<typeof projectPolygonSearchSchema>;
