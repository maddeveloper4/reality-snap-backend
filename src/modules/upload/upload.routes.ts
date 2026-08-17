import { Router } from 'express';
import { handleFileUploadController } from './upload.controller';
import { authenticate, uploadMemory, validateMagicNumberMiddleware, writeRateLimiter } from '../../middlewares';

const router = Router();

router.use(authenticate);
router.use(writeRateLimiter);

// Property Images (JPEG, PNG, WEBP)
router.post(
  '/property-images',
  uploadMemory.array('images', 20),
  validateMagicNumberMiddleware(['image/jpeg', 'image/png', 'image/webp']),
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
  handleFileUploadController
);

// Brochures (PDF, JPEG, PNG, WEBP)
router.post(
  '/brochures',
  uploadMemory.array('brochures', 5),
  validateMagicNumberMiddleware(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  handleFileUploadController
);

// Profile Images (JPEG, PNG, WEBP)
router.post(
  '/profile-image',
  uploadMemory.single('image'),
  validateMagicNumberMiddleware(['image/jpeg', 'image/png', 'image/webp']),
  handleFileUploadController
);

export const uploadRoutes = router;
