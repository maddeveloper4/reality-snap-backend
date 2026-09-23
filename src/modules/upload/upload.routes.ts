import { Router } from 'express';
import {
  handleFileUploadController,
  generatePresignedUrlController,
  deleteUploadedFileController,
  uploadSecureDocumentController,
} from './upload.controller';
import {
  authenticate,
  uploadMemory,
  uploadImageMemory,
  uploadVideoMemory,
  uploadDocumentMemory,
  validateMagicNumberMiddleware,
  validateImageQualityMiddleware,
  writeRateLimiter,
  validateRequest,
} from '../../middlewares';
import { presignedUrlSchema, secureDocumentSchema, deleteFileSchema } from './upload.validator';
import { MEDIA_LIMITS } from '../../config/media.config';

const router = Router();

router.use(authenticate);
router.use(writeRateLimiter);

// 1. Property Images (JPEG, PNG, WEBP) - Requires High-Resolution (Min 1080p) & Watermark Filter
router.post(
  '/property-images',
  uploadImageMemory.array('images', MEDIA_LIMITS.PROPERTY_MAX_IMAGES),
  validateMagicNumberMiddleware(['image/jpeg', 'image/png', 'image/webp']),
  validateImageQualityMiddleware({ targetType: 'property', minDimension: 1080, rejectWatermarks: true }),
  handleFileUploadController
);

// 2. Property Videos (MP4)
router.post(
  '/property-videos',
  uploadVideoMemory.array('videos', MEDIA_LIMITS.PROPERTY_MAX_VIDEOS),
  validateMagicNumberMiddleware(['video/mp4']),
  handleFileUploadController
);

// 2b. Property Price Sheet (PDF Only)
router.post(
  '/price-sheet',
  uploadDocumentMemory.single('priceSheet'),
  validateMagicNumberMiddleware(['application/pdf']),
  handleFileUploadController
);

// 3. Documents / Floorplans (PDF, JPEG, PNG)
router.post(
  '/documents',
  uploadDocumentMemory.fields([
    { name: 'documents', maxCount: 10 },
    { name: 'document', maxCount: 5 },
    { name: 'file', maxCount: 5 },
    { name: 'files', maxCount: 10 },
  ]),
  validateMagicNumberMiddleware(['application/pdf', 'image/jpeg', 'image/png']),
  validateImageQualityMiddleware({ targetType: 'document', minDimension: 400, rejectWatermarks: false }),
  handleFileUploadController
);

// 4. Brochures (PDF, JPEG, PNG, WEBP)
router.post(
  '/brochures',
  uploadDocumentMemory.fields([
    { name: 'brochures', maxCount: 10 },
    { name: 'brochure', maxCount: 5 },
    { name: 'file', maxCount: 5 },
    { name: 'files', maxCount: 10 },
  ]),
  validateMagicNumberMiddleware(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  validateImageQualityMiddleware({ targetType: 'document', minDimension: 400, rejectWatermarks: false }),
  handleFileUploadController
);

// 5. Profile Images / Avatars (JPEG, PNG, WEBP) - Min 300px
router.post(
  '/profile-image',
  uploadImageMemory.single('image'),
  validateMagicNumberMiddleware(['image/jpeg', 'image/png', 'image/webp']),
  validateImageQualityMiddleware({ targetType: 'avatar', minDimension: 300, rejectWatermarks: false }),
  handleFileUploadController
);

// 6. Direct Cloud Presigned Upload URL Generation
router.post(
  '/presigned-url',
  validateRequest({ body: presignedUrlSchema }),
  generatePresignedUrlController
);

// 7. Secure Legal Document Upload (with SHA-256 integrity hash)
router.post(
  '/document-secure',
  uploadDocumentMemory.single('document'),
  validateMagicNumberMiddleware(['application/pdf', 'image/jpeg', 'image/png']),
  validateRequest({ body: secureDocumentSchema }),
  uploadSecureDocumentController
);

// 8. Delete Uploaded File / Media Asset
router.delete(
  '/:key(*)',
  deleteUploadedFileController
);

router.delete(
  '/',
  validateRequest({ body: deleteFileSchema }),
  deleteUploadedFileController
);

export const uploadRoutes = router;
