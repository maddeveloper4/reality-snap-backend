import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  phone: z.string().optional(),
  avatar: z.string().nullable().optional(),
  bio: z.string().max(500).optional(),
  city: z.string().optional(),
  preferences: z.object({
    notifications: z.boolean().optional(),
    currency: z.string().optional(),
    language: z.string().optional(),
    theme: z.string().optional(),
  }).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const saveSearchSchema = z.object({
  title: z.string().min(1, 'Search title is required'),
  query: z.record(z.any()),
});

export const saveAddressSchema = z.object({
  label: z.string().default('home'),
  line1: z.string().optional(),
  landmark: z.string().optional(),
  locality: z.string().optional(),
  city: z.string().default('Hyderabad'),
  state: z.string().default('Telangana'),
  pincode: z.string().optional(),
  isDefault: z.boolean().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

export const updatePreferencesSchema = z.object({
  notifications: z.boolean().optional(),
  currency: z.string().optional(),
  language: z.string().optional(),
});

export const banUserSchema = z.object({
  reason: z.string().min(1, 'Reason for banning is required'),
});

export const submitKYCSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    return {
      ...val,
      docType: (val.docType || val.idType || '').toLowerCase(),
      docNumberMasked: val.docNumberMasked || val.idNumber || '',
    };
  }
  return val;
}, z.object({
  docType: z.enum(['aadhaar', 'pan', 'passport', 'business_registration', 'rera_license', 'gst_certificate', 'voter_id']).or(z.string().min(1)),
  docNumberMasked: z.string().min(1, 'Document number is required').max(50),
  frontImageUrl: z.string().url('Front document image must be a valid URL').or(z.string().regex(/^\/?uploads\//)).optional(),
  backImageUrl: z.string().url('Back document image must be a valid URL').or(z.string().regex(/^\/?uploads\//)).optional(),
}));

export const adminCreateUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.string().min(1).default('buyer'),
  phone: z.string().optional(),
  category: z.string().optional(),
  isEmailVerified: z.boolean().default(true),
});

export const adminUserQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  role: z.preprocess((v) => (v === 'all' || !v ? undefined : v), z.string().optional()),
  status: z.preprocess((v) => (v === 'all' ? undefined : v), z.string().optional()),
  isBanned: z.coerce.boolean().optional(),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  phone: z.string().optional(),
  role: z.string().min(1).optional(),
  category: z.string().optional(),
  isBanned: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const savedVendorParamsSchema = z.object({
  vendorId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid vendor ID'),
});

export const savedVendorsQuerySchema = z.object({
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SaveAddressInput = z.infer<typeof saveAddressSchema>;
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
export type BanUserInput = z.infer<typeof banUserSchema>;
export type SubmitKYCInput = z.infer<typeof submitKYCSchema>;
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type AdminUserQueryInput = z.infer<typeof adminUserQuerySchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
export type SavedVendorParamsInput = z.infer<typeof savedVendorParamsSchema>;
export type SavedVendorsQueryInput = z.infer<typeof savedVendorsQuerySchema>;

