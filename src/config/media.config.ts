/**
 * Centralized Media Upload & Restriction Configuration
 * Configurable via environment variables with safe enterprise defaults.
 */
export const MEDIA_LIMITS = {
  // Maximum number of images allowed per property listing
  PROPERTY_MAX_IMAGES: Number(process.env.PROPERTY_MAX_IMAGES) || 20,

  // Maximum number of videos allowed per property listing
  PROPERTY_MAX_VIDEOS: Number(process.env.PROPERTY_MAX_VIDEOS) || 2,

  // Maximum allowed video duration in seconds (client-enforced and validated)
  MAX_VIDEO_DURATION_SECONDS: Number(process.env.MAX_VIDEO_DURATION_SECONDS) || 30,

  // Maximum file size in bytes
  MAX_IMAGE_SIZE_BYTES: Number(process.env.MAX_IMAGE_SIZE_BYTES) || 10 * 1024 * 1024, // 10MB
  MAX_VIDEO_SIZE_BYTES: Number(process.env.MAX_VIDEO_SIZE_BYTES) || 50 * 1024 * 1024, // 50MB
  MAX_PRICE_SHEET_SIZE_BYTES: Number(process.env.MAX_PRICE_SHEET_SIZE_BYTES) || 10 * 1024 * 1024, // 10MB
  MAX_DOCUMENT_SIZE_BYTES: Number(process.env.MAX_DOCUMENT_SIZE_BYTES) || 15 * 1024 * 1024, // 15MB

  // Allowed MIME types
  ALLOWED_IMAGE_MIMES: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const,
  ALLOWED_VIDEO_MIMES: ['video/mp4'] as const,
  ALLOWED_DOC_MIMES: ['application/pdf', 'image/jpeg', 'image/png'] as const,
  ALLOWED_PRICE_SHEET_MIMES: ['application/pdf'] as const,
};
