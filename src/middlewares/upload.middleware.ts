import multer from 'multer';
import { Request, Response, NextFunction } from 'express';
import { verifyMagicNumber } from '../utils';
import { AppError } from '../utils';

import { config } from '../config';

const storage = multer.memoryStorage();

/**
 * Creates a memory-storage multer instance with a dynamic MB size limit.
 */
export const createUploadMemory = (maxSizeMb: number) =>
  multer({
    storage,
    limits: {
      fileSize: maxSizeMb * 1024 * 1024,
    },
  });

// Standard file upload middleware (using MAX_FILE_SIZE_MB env)
export const uploadMemory = createUploadMemory(config.storage.maxFileSizeMb);

// Video upload middleware (using MAX_VIDEO_SIZE_MB env)
export const uploadVideoMemory = createUploadMemory(config.storage.maxVideoSizeMb);

// Image upload middleware (using MAX_IMAGE_SIZE_MB env)
export const uploadImageMemory = createUploadMemory(config.storage.maxImageSizeMb);

// Document upload middleware (using MAX_DOCUMENT_SIZE_MB env)
export const uploadDocumentMemory = createUploadMemory(config.storage.maxDocumentSizeMb);

export const validateMagicNumberMiddleware = (allowedMimeTypes: string[]) => {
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

    for (const file of files) {
      const isValid = verifyMagicNumber(file.buffer, allowedMimeTypes);
      if (!isValid) {
        return next(
          new AppError(
            `Security validation failed: File '${file.originalname}' has invalid magic-number bytes for allowed types (${allowedMimeTypes.join(', ')})`,
            400
          )
        );
      }
    }

    next();
  };
};
