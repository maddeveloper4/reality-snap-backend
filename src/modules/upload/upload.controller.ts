import { Request, Response } from 'express';
import { sendSuccess, asyncHandler, AppError } from '../../utils';
import path from 'path';
import fs from 'fs';
import { config } from '../../config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const s3Client =
  config.storage.aws.accessKeyId &&
  config.storage.aws.secretAccessKey &&
  config.storage.aws.bucket
    ? new S3Client({
        region: config.storage.aws.region,
        credentials: {
          accessKeyId: config.storage.aws.accessKeyId,
          secretAccessKey: config.storage.aws.secretAccessKey,
        },
      })
    : null;

const buildPublicUrl = (key: string) => {
  if (config.storage.aws.cloudfrontUrl) {
    return `${config.storage.aws.cloudfrontUrl.replace(/\/$/, '')}/${key}`;
  }

  return `https://${config.storage.aws.bucket}.s3.${config.storage.aws.region}.amazonaws.com/${key}`;
};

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

  const result = await Promise.all(
    files.map(async (file) => {
      const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
      const key = `${config.storage.uploadDir}/${filename}`;

      if (config.storage.driver === 's3') {
        if (!s3Client || !config.storage.aws.bucket) {
          throw new AppError('S3 storage is not configured', 500);
        }

        await s3Client.send(
          new PutObjectCommand({
            Bucket: config.storage.aws.bucket,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
          })
        );

        return {
          url: buildPublicUrl(key),
          key,
          originalname: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          ...(file.imageMetadata
            ? {
                dimensions: {
                  width: file.imageMetadata.width,
                  height: file.imageMetadata.height,
                },
                aspectRatio: file.imageMetadata.aspectRatio,
                qualityScore: file.imageMetadata.qualityScore,
              }
            : {}),
        };
      }

      const uploadDir = path.join(process.cwd(), config.storage.uploadDir);
      if (!fs.existsSync(uploadDir)) {
        await fs.promises.mkdir(uploadDir, { recursive: true });
      }

      const filePath = path.join(uploadDir, filename);
      await fs.promises.writeFile(filePath, file.buffer);

      return {
        url: `/${config.storage.uploadDir}/${filename}`,
        key: filename,
        originalname: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        ...(file.imageMetadata
          ? {
              dimensions: {
                width: file.imageMetadata.width,
                height: file.imageMetadata.height,
              },
              aspectRatio: file.imageMetadata.aspectRatio,
              qualityScore: file.imageMetadata.qualityScore,
            }
          : {}),
      };
    })
  );

  return sendSuccess(res, 200, 'Files uploaded successfully', result);
});
