import multer from 'multer';
import { Request, Response, NextFunction } from 'express';
import { verifyMagicNumber } from '../utils';
import { AppError } from '../utils';

const storage = multer.memoryStorage();

export const uploadMemory = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB default limit
  },
});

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
