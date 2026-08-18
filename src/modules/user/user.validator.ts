import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  phone: z.string().optional(),
  avatar: z.string().nullable().optional(),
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

export const submitKYCSchema = z.object({
  docType: z.enum(['aadhaar', 'pan', 'passport', 'business_registration']),
  docNumberMasked: z.string().min(4, 'Masked document number is required').max(50),
  frontImageUrl: z.string().url('Front document image must be a valid URL'),
  backImageUrl: z.string().url('Back document image must be a valid URL').optional(),
});

export const adminUserQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  role: z.enum(['buyer', 'agent', 'owner', 'builder', 'vendor', 'admin']).optional(),
  isBanned: z.coerce.boolean().optional(),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  phone: z.string().optional(),
  role: z.enum(['buyer', 'agent', 'owner', 'builder', 'vendor', 'admin']).optional(),
  isBanned: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SaveAddressInput = z.infer<typeof saveAddressSchema>;
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
export type BanUserInput = z.infer<typeof banUserSchema>;
export type SubmitKYCInput = z.infer<typeof submitKYCSchema>;
export type AdminUserQueryInput = z.infer<typeof adminUserQuerySchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
