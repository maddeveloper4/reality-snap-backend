import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/app-error.utils';
import { validateImageQuality, ImageQualityOptions } from '../utils/image-quality.util';

export interface ImageFileMetadata {
  width: number;
  height: number;
  aspectRatio: string;
  qualityScore: number;
  format: 'jpeg' | 'png' | 'webp';
  isWatermarked?: boolean;
  detectedOverlay?: string;
}

declare global {
  namespace Express {
    namespace Multer {
      interface File {
        imageMetadata?: ImageFileMetadata;
      }
    }
  }
}

export interface ImageQualityMiddlewareOptions extends ImageQualityOptions {
  targetType?: 'property' | 'avatar' | 'document' | 'general';
}

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const validateImageQualityMiddleware = (
  customOptions: ImageQualityMiddlewareOptions = {}
) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.files && !req.file) {
      return next();
    }

    const files: Express.Multer.File[] = req.files
      ? Array.isArray(req.files)
        ? req.files
        : Object.values(req.files).flat()
      : req.file
        ? [req.file]
        : [];

    // Derive defaults based on targetType
    const options: ImageQualityOptions = {
      minDimension:
        customOptions.minDimension ??
        (customOptions.targetType === 'avatar' ? 300 : customOptions.targetType === 'property' ? 1080 : 600),
      requireHighRes: customOptions.requireHighRes ?? (customOptions.targetType === 'property'),
      maxAspectRatio: customOptions.maxAspectRatio ?? 3.5,
      minAspectRatio: customOptions.minAspectRatio ?? 0.28,
      rejectWatermarks: customOptions.rejectWatermarks ?? (customOptions.targetType === 'property'),
      ...customOptions,
    };

    for (const file of files) {
      // Only apply quality checks to images
      if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
        continue;
      }

      const qualityResult = validateImageQuality(file.buffer, options);

      if (!qualityResult.isValid) {
        return next(
          new AppError(
            `Image quality bar rejected '${file.originalname}': ${qualityResult.reason || 'Failed quality threshold.'}`,
            400
          )
        );
      }

      // Attach parsed dimension metadata directly to the Multer file object
      file.imageMetadata = {
        width: qualityResult.width,
        height: qualityResult.height,
        aspectRatio: qualityResult.aspectRatio,
        qualityScore: qualityResult.qualityScore,
        format: qualityResult.format,
        isWatermarked: qualityResult.isWatermarked,
        detectedOverlay: qualityResult.detectedOverlay,
      };
    }

    next();
  };
};
