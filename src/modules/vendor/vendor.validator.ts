import { z } from 'zod';

export const VENDOR_CATEGORIES = [
  'interior_design',
  'legal_advisory',
  'architecture',
  'home_loans',
  'cleaning',
  'packers_movers',
  'general_maintenance',
] as const;

export const createVendorSchema = z.object({
  name: z.string().min(2).max(150),
  category: z.enum(VENDOR_CATEGORIES),
  description: z.string().max(3000).optional(),
  phone: z.string().min(5),
  email: z.string().email(),
  website: z.string().url().optional(),
  city: z.string().min(1),
  address: z.string().optional(),
  yearsInOperation: z.coerce.number().optional(),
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
      })
    )
    .default([]),
});

export const updateVendorSchema = createVendorSchema.partial();

export const verifyVendorSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const vendorQuerySchema = z.object({
  category: z.enum(VENDOR_CATEGORIES).optional(),
  city: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateVendorInput = z.infer<typeof createVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type VerifyVendorInput = z.infer<typeof verifyVendorSchema>;
export type VendorQueryInput = z.infer<typeof vendorQuerySchema>;
