import { z } from 'zod';

export const presignedUrlSchema = z.object({
  filename: z.string().min(3, 'Filename must be at least 3 characters').max(200),
  contentType: z.string().min(3, 'Content-Type is required'),
  targetFolder: z
    .enum(['property-images', 'property-videos', 'documents', 'brochures', 'profile-image'])
    .default('property-images'),
  fileSize: z.number().min(1).max(524288000, 'File size exceeds maximum limit of 500MB').optional(),
});

export const secureDocumentSchema = z.object({
  category: z
    .enum([
      'rera_certificate',
      'title_deed',
      'property_tax_receipt',
      'occupancy_certificate',
      'building_plan',
      'noc_certificate',
      'general',
    ])
    .default('general'),
  documentType: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export const deleteFileSchema = z.object({
  key: z
    .string()
    .min(3, 'File key is required')
    .refine((val) => !val.includes('..') && !val.startsWith('/'), {
      message: 'Invalid file key format: path traversal not permitted',
    }),
});

export type PresignedUrlInput = z.infer<typeof presignedUrlSchema>;
export type SecureDocumentInput = z.infer<typeof secureDocumentSchema>;
export type DeleteFileInput = z.infer<typeof deleteFileSchema>;
