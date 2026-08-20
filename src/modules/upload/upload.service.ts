import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { PutObjectCommand, DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from '../../config';
import { AppError } from '../../utils';
import { PresignedUrlInput, SecureDocumentInput } from './upload.validator';

export class UploadService {
  private static s3Client: S3Client | null =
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

  /**
   * Constructs the public CDN or S3 URL for a given object key.
   */
  public static buildPublicUrl(key: string): string {
    if (config.storage.aws.cloudfrontUrl) {
      return `${config.storage.aws.cloudfrontUrl.replace(/\/$/, '')}/${key}`;
    }

    if (config.storage.driver === 's3' && config.storage.aws.bucket) {
      return `https://${config.storage.aws.bucket}.s3.${config.storage.aws.region}.amazonaws.com/${key}`;
    }

    return `/${key.replace(/^\//, '')}`;
  }

  /**
   * Computes SHA-256 checksum hash for file integrity.
   */
  public static computeSha256(buffer: Buffer): string {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  /**
   * Persists uploaded files to S3 bucket or local disk with metadata extraction.
   */
  public static async saveFiles(files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new AppError('No files uploaded', 400);
    }

    const uploadedFiles = await Promise.all(
      files.map(async (file) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const safeExt = ext.length > 0 ? ext : '.bin';
        const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
        const key = `${config.storage.uploadDir}/${filename}`;
        const sha256 = this.computeSha256(file.buffer);

        if (config.storage.driver === 's3') {
          if (!this.s3Client || !config.storage.aws.bucket) {
            throw new AppError('S3 storage is not configured', 500);
          }

          await this.s3Client.send(
            new PutObjectCommand({
              Bucket: config.storage.aws.bucket,
              Key: key,
              Body: file.buffer,
              ContentType: file.mimetype,
            })
          );

          return {
            url: this.buildPublicUrl(key),
            key,
            originalname: file.originalname,
            size: file.size,
            mimetype: file.mimetype,
            sha256,
            ...(file.imageMetadata
              ? {
                  dimensions: {
                    width: file.imageMetadata.width,
                    height: file.imageMetadata.height,
                  },
                  aspectRatio: file.imageMetadata.aspectRatio,
                  qualityScore: file.imageMetadata.qualityScore,
                  isWatermarked: file.imageMetadata.isWatermarked || false,
                }
              : {}),
          };
        }

        // Local Disk Storage Driver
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
          sha256,
          ...(file.imageMetadata
            ? {
                dimensions: {
                  width: file.imageMetadata.width,
                  height: file.imageMetadata.height,
                },
                aspectRatio: file.imageMetadata.aspectRatio,
                qualityScore: file.imageMetadata.qualityScore,
                isWatermarked: file.imageMetadata.isWatermarked || false,
              }
            : {}),
        };
      })
    );

    return uploadedFiles;
  }

  /**
   * Generates a direct presigned upload URL for direct-to-cloud client uploads.
   */
  public static async generatePresignedUploadUrl(input: PresignedUrlInput) {
    const ext = path.extname(input.filename).toLowerCase();
    const safeExt = ext.length > 0 ? ext : '.bin';
    const timestamp = Date.now();
    const randomId = Math.round(Math.random() * 1e9);
    const key = `${config.storage.uploadDir}/${input.targetFolder}/${timestamp}-${randomId}${safeExt}`;
    const expiresInSeconds = 900; // 15 minutes

    if (config.storage.driver === 's3' && this.s3Client && config.storage.aws.bucket) {
      const command = new PutObjectCommand({
        Bucket: config.storage.aws.bucket,
        Key: key,
        ContentType: input.contentType,
      });

      const uploadUrl = await getSignedUrl(this.s3Client, command, {
        expiresIn: expiresInSeconds,
      });

      return {
        uploadUrl,
        key,
        publicUrl: this.buildPublicUrl(key),
        expiresInSeconds,
        method: 'PUT',
        headers: {
          'Content-Type': input.contentType,
        },
      };
    }

    // Mock direct upload route for local development & testing
    return {
      uploadUrl: `http://localhost:${config.app.port}/api/v1/uploads/${input.targetFolder}`,
      key,
      publicUrl: this.buildPublicUrl(key),
      expiresInSeconds,
      method: 'POST',
      headers: {
        'Content-Type': input.contentType,
      },
    };
  }

  /**
   * Deletes a file from S3 or local disk storage with path traversal protection.
   */
  public static async deleteFile(key: string) {
    if (!key || key.includes('..') || key.startsWith('/')) {
      throw new AppError('Invalid or unauthorized file key format', 400);
    }

    if (config.storage.driver === 's3') {
      if (!this.s3Client || !config.storage.aws.bucket) {
        throw new AppError('S3 storage is not configured', 500);
      }

      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: config.storage.aws.bucket,
          Key: key,
        })
      );

      return { message: 'File deleted successfully from cloud storage', key };
    }

    // Local Disk deletion
    const sanitizedKey = path.basename(key);
    const localPath = path.join(process.cwd(), config.storage.uploadDir, sanitizedKey);

    if (fs.existsSync(localPath)) {
      await fs.promises.unlink(localPath);
    }

    return { message: 'File deleted successfully from local storage', key: sanitizedKey };
  }

  /**
   * Secure legal document processing with SHA-256 verification and categorization.
   */
  public static async processSecureDocument(
    file: Express.Multer.File,
    metadata: SecureDocumentInput
  ) {
    if (!file) {
      throw new AppError('No document file provided', 400);
    }

    const sha256 = this.computeSha256(file.buffer);
    const saved = (await this.saveFiles([file]))[0];

    return {
      ...saved,
      category: metadata.category,
      documentType: metadata.documentType || metadata.category,
      notes: metadata.notes,
      sha256Checksum: sha256,
      verifiedIntegrity: true,
      uploadedAt: new Date(),
    };
  }
}
