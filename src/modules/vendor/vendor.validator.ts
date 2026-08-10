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
  portfolio: z
    .array(
      z.object({
        title: z.string().min(1),
        url: z.string().url(),
      })
    )
    .default([]),
});

export const updateVendorSchema = createVendorSchema.partial();

export const vendorQuerySchema = z.object({
  category: z.enum(VENDOR_CATEGORIES).optional(),
  city: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateVendorInput = z.infer<typeof createVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type VendorQueryInput = z.infer<typeof vendorQuerySchema>;
