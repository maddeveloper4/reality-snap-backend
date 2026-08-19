import { Router } from 'express';
import { handleFileUploadController } from './upload.controller';
import {
  authenticate,
  uploadMemory,
  validateMagicNumberMiddleware,
  validateImageQualityMiddleware,
  writeRateLimiter,
} from '../../middlewares';

const router = Router();

router.use(authenticate);
router.use(writeRateLimiter);

// Property Images (JPEG, PNG, WEBP) - Requires High-Resolution (Min 1080p)
router.post(
  '/property-images',
  uploadMemory.array('images', 20),
  validateMagicNumberMiddleware(['image/jpeg', 'image/png', 'image/webp']),
  validateImageQualityMiddleware({ targetType: 'property', minDimension: 1080 }),
  handleFileUploadController
);

// Property Videos (MP4)
router.post(
  '/property-videos',
  uploadMemory.array('videos', 5),
  validateMagicNumberMiddleware(['video/mp4']),
  handleFileUploadController
);

// Documents / Floorplans (PDF, JPEG, PNG)
router.post(
  '/documents',
  uploadMemory.array('documents', 5),
  validateMagicNumberMiddleware(['application/pdf', 'image/jpeg', 'image/png']),
  validateImageQualityMiddleware({ targetType: 'document', minDimension: 400 }),
  handleFileUploadController
);

// Brochures (PDF, JPEG, PNG, WEBP)
router.post(
  '/brochures',
  uploadMemory.array('brochures', 5),
  validateMagicNumberMiddleware(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  validateImageQualityMiddleware({ targetType: 'document', minDimension: 400 }),
  handleFileUploadController
);

// Profile Images / Avatars (JPEG, PNG, WEBP) - Min 300px
router.post(
  '/profile-image',
  uploadMemory.single('image'),
  validateMagicNumberMiddleware(['image/jpeg', 'image/png', 'image/webp']),
  validateImageQualityMiddleware({ targetType: 'avatar', minDimension: 300 }),
  handleFileUploadController
);

export const uploadRoutes = router;
