import { Request, Response } from 'express';
import { sendSuccess, asyncHandler, AppError } from '../../utils';
import { UploadService } from './upload.service';

export const handleFileUploadController = asyncHandler(async (req: Request, res: Response) => {
  const files: Express.Multer.File[] = req.files
    ? Array.isArray(req.files)
      ? req.files
      : Object.values(req.files).flat()
    : req.file
      ? [req.file]
      : [];

  if (files.length === 0) {
    throw new AppError('No files uploaded', 400);
  }

  const userId = req.user?.id || (req.user as any)?._id;
  const result = await UploadService.saveFiles(files, userId ? String(userId) : undefined);
  const urls = result.map((item) => item.url);
  return sendSuccess(res, 200, 'Files uploaded successfully', result, undefined, {
    urls,
    url: urls[0],
  });
});

export const generatePresignedUrlController = asyncHandler(async (req: Request, res: Response) => {
  const result = await UploadService.generatePresignedUploadUrl(req.body);
  return sendSuccess(res, 200, 'Presigned upload URL generated successfully', result);
});

export const deleteUploadedFileController = asyncHandler(async (req: Request, res: Response) => {
  const key = req.params.key || req.body.key;
  if (!key) {
    throw new AppError('File key parameter is required', 400);
  }

  const userId = req.user?.id || (req.user as any)?._id;
  const userRole = req.user?.role;
  const result = await UploadService.deleteFile(key, {
    id: userId ? String(userId) : undefined,
    role: userRole,
  });
  return sendSuccess(res, 200, result.message, { key: result.key });
});

export const uploadSecureDocumentController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('No document file uploaded', 400);
  }

  const result = await UploadService.processSecureDocument(req.file, req.body);
  return sendSuccess(res, 201, 'Secure document uploaded and verified successfully', result);
});
