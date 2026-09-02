import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request, Response, NextFunction } from 'express';
import { verifyMagicNumber } from '../utils';
import { AppError } from '../utils';
import { config } from '../config';

const memoryStorage = multer.memoryStorage();

// Ensure temporary spool directory exists for streaming large uploads without heap bloat
const spoolDirectory = path.resolve(process.cwd(), 'storage', 'tmp');
if (!fs.existsSync(spoolDirectory)) {
  fs.mkdirSync(spoolDirectory, { recursive: true });
}

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, spoolDirectory);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ext.length > 0 ? ext : '.bin';
    const uniqueName = `spool-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
    cb(null, uniqueName);
  },
});

/**
 * Creates a memory-storage multer instance with a dynamic MB size limit (for small files < 5MB).
 */
export const createUploadMemory = (maxSizeMb: number) =>
  multer({
    storage: memoryStorage,
    limits: {
      fileSize: maxSizeMb * 1024 * 1024,
    },
  });

/**
 * Creates a disk-storage multer instance for large files (videos, high-res batches) to prevent V8 OOM.
 */
export const createUploadDisk = (maxSizeMb: number) =>
  multer({
    storage: diskStorage,
    limits: {
      fileSize: maxSizeMb * 1024 * 1024,
    },
  });

// Standard file upload middleware (using MAX_FILE_SIZE_MB env)
export const uploadMemory = createUploadMemory(config.storage.maxFileSizeMb);

// Video upload middleware (spools to disk to prevent V8 heap memory exhaustion)
export const uploadVideoDisk = createUploadDisk(config.storage.maxVideoSizeMb);
export const uploadVideoMemory = uploadVideoDisk; // Alias for backwards compatibility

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
      let headerBuffer: Buffer | null = null;

      if (file.buffer) {
        headerBuffer = file.buffer.slice(0, 64);
      } else if (file.path && fs.existsSync(file.path)) {
        try {
          const fd = fs.openSync(file.path, 'r');
          const buf = Buffer.alloc(64);
          const bytesRead = fs.readSync(fd, buf, 0, 64, 0);
          fs.closeSync(fd);
          headerBuffer = buf.slice(0, bytesRead);
        } catch {
          headerBuffer = null;
        }
      }

      const isValid = headerBuffer ? verifyMagicNumber(headerBuffer, allowedMimeTypes) : false;
      if (!isValid) {
        // Clean up spool file on validation failure
        if (file.path && fs.existsSync(file.path)) {
          try {
            fs.unlinkSync(file.path);
          } catch {}
        }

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

