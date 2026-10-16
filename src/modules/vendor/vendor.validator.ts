import { z } from 'zod';

export const VENDOR_CATEGORIES = [
  'interior_design',
  'legal_advisory',
  'architecture',
  'home_loans',
  'cleaning',
  'packers_movers',
  'home_essentials',
  'electrical',
  'plumbing',
  'furniture',
  'renovation',
  'home_vastu',
  'property_management',
  'landscaping',
  'decor',
  'flooring_tiles',
  'general_maintenance',
] as const;

export const VENDOR_PRIMARY_CATEGORIES = ['residential', 'commercial'] as const;
export const VENDOR_LISTING_TYPES = ['sell', 'rent', 'lease'] as const;

export const VENDOR_CATEGORY_ALIASES: Record<string, typeof VENDOR_CATEGORIES[number]> = {
  interiors: 'interior_design',
  interior: 'interior_design',
  legal_analysis: 'legal_advisory',
  legal: 'legal_advisory',
  vastu: 'home_vastu',
  vaastu: 'home_vastu',
  home_vaastu: 'home_vastu',
  loans: 'home_loans',
  loan: 'home_loans',
  maintenance: 'home_essentials',
  general_maintenance: 'home_essentials',
  packers: 'packers_movers',
  electrician: 'electrical',
  plumber: 'plumbing',
  tiles: 'flooring_tiles',
  flooring: 'flooring_tiles',
};


export const normalizeVendorCategory = (cat?: string): typeof VENDOR_CATEGORIES[number] | undefined => {
  if (!cat) return undefined;
  const normalized = cat.toLowerCase().trim().replace(/-/g, '_');
  if (VENDOR_CATEGORY_ALIASES[normalized]) {
    return VENDOR_CATEGORY_ALIASES[normalized];
  }
  return VENDOR_CATEGORIES.includes(normalized as any) ? (normalized as typeof VENDOR_CATEGORIES[number]) : undefined;
};

export const createVendorSchema = z.object({
  name: z.string().min(2).max(150),
  category: z.preprocess((val: any) => (typeof val === 'string' ? normalizeVendorCategory(val) || val : val), z.enum(VENDOR_CATEGORIES)),
  primaryCategory: z.enum(VENDOR_PRIMARY_CATEGORIES).optional(),
  subCategory: z.string().optional(),
  supportedListingTypes: z.array(z.enum(VENDOR_LISTING_TYPES)).optional(),
  services: z.array(z.string()).optional(),
  description: z.string().max(3000).optional(),
  phone: z.string().min(5),
  email: z.string().email(),
  website: z.string().url().optional(),
  city: z.string().min(1),
  address: z.string().optional(),
  yearsInOperation: z.coerce.number().optional(),
  completedProjects: z.coerce.number().min(0).optional(),
  teamSize: z.coerce.number().optional(),
  cities: z.array(z.string()).optional(),
  availability: z.boolean().optional(),
  whatsappNumber: z.string().optional(),
  pricing: z
    .object({
      type: z.string().optional(),
      startingPrice: z.coerce.number().optional(),
      currency: z.string().optional(),
    })
    .optional(),
  logo: z.string().optional().or(z.literal('')),
  coverImage: z.string().optional().or(z.literal('')),
  portfolio: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        images: z.array(z.string()).optional(),
        videoUrls: z.array(z.string()).optional(),
        virtualTourUrl: z.string().url('Invalid virtual tour URL').optional().or(z.literal('')),
      })
    )
    .default([]),
});

export const updateVendorSchema = createVendorSchema.partial();

export const saveVendorDraftSchema = createVendorSchema.partial().extend({
  draftId: z.string().optional(),
});

export const publishVendorSchema = createVendorSchema.partial();

export const verifyVendorSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const vendorQuerySchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object' && typeof val.category === 'string') {
    const normalized = normalizeVendorCategory(val.category);
    if (normalized) {
      return { ...val, category: normalized };
    }
  }
  return val;
}, z.object({
  status: z.enum(['draft', 'active', 'pending', 'suspended', 'all']).optional(),
  category: z.enum(VENDOR_CATEGORIES).optional(),
  primaryCategory: z.enum(VENDOR_PRIMARY_CATEGORIES).optional(),
  subCategory: z.string().optional(),
  supportedListingType: z.enum(VENDOR_LISTING_TYPES).optional(),
  city: z.string().optional(),
  search: z.string().optional(),
  rating: z.coerce.number().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  minCompletedProjects: z.coerce.number().min(0).optional(),
  subcategories: z.union([z.string(), z.array(z.string())]).optional(),
  specializations: z.union([z.string(), z.array(z.string())]).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
}));

export const addBookingSlotsSchema = z.object({
  slots: z.array(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
      timeSlot: z.string().min(3, 'Time slot must be specified (e.g. 10:00 AM - 11:00 AM)'),
    })
  ).min(1, 'At least one slot must be provided'),
});

export const bookVendorSlotSchema = z.object({
  slotId: z.string().min(1, 'Slot ID is required'),
  clientName: z.string().min(2, 'Name is required'),
  clientPhone: z.string().min(5, 'Phone number is required'),
  clientEmail: z.string().email().optional(),
  userNotes: z.string().max(1000).optional(),
});

export const updateVendorSlotStatusSchema = z.object({
  status: z.enum(['available', 'booked', 'blocked']),
});

export type CreateVendorInput = z.infer<typeof createVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type SaveVendorDraftInput = z.infer<typeof saveVendorDraftSchema>;
export type PublishVendorInput = z.infer<typeof publishVendorSchema>;
export type VerifyVendorInput = z.infer<typeof verifyVendorSchema>;
export type VendorQueryInput = z.infer<typeof vendorQuerySchema>;
export type AddBookingSlotsInput = z.infer<typeof addBookingSlotsSchema>;
export type BookVendorSlotInput = z.infer<typeof bookVendorSlotSchema>;
export type UpdateVendorSlotStatusInput = z.infer<typeof updateVendorSlotStatusSchema>;
