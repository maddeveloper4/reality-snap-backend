import { Request, Response } from 'express';
import { sendSuccess, asyncHandler, AppError } from '../../utils';
import path from 'path';
import fs from 'fs';
import { config } from '../../config';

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

  const uploadDir = path.join(process.cwd(), config.storage.uploadDir);
  if (!fs.existsSync(uploadDir)) {
    await fs.promises.mkdir(uploadDir, { recursive: true });
  }

  const result = await Promise.all(
    files.map(async (file) => {
      const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
      const filePath = path.join(uploadDir, filename);

      await fs.promises.writeFile(filePath, file.buffer);

      return {
        url: `/${config.storage.uploadDir}/${filename}`,
        key: filename,
        originalname: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
      };
    })
  );

  return sendSuccess(res, 200, 'Files uploaded successfully', result);
});
