import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { spawn } from 'child_process';
import mongoose from 'mongoose';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  CopyObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Backup, type IBackup } from './backup.model';
import { config } from '../../config/env.config';
import { logger } from '../../config/logger.config';
import { AppError } from '../../utils';

const isS3Configured = Boolean(
  config.storage.aws.accessKeyId &&
    config.storage.aws.secretAccessKey &&
    (config.backup.bucket || config.storage.aws.bucket)
);

const s3Client = isS3Configured
  ? new S3Client({
      region: config.storage.aws.region,
      credentials: {
        accessKeyId: config.storage.aws.accessKeyId!,
        secretAccessKey: config.storage.aws.secretAccessKey!,
      },
    })
  : null;

export class BackupService {
  /**
   * Format bytes to human-readable string (e.g. 248 KB, 12.8 MB, 1.4 GB)
   */
  public static formatBytes(bytes: number, decimals = 1): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  }

  /**
   * Generate standard timestamp formatted filename (e.g. 2026-09-01_105435.gz)
   */
  public static getTimestampFilename(date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    const seconds = pad(date.getSeconds());

    return `${year}-${month}-${day}_${hours}${minutes}${seconds}.gz`;
  }

  /**
   * Ensure temporary backup working directory exists on local disk
   */
  public static ensureTempDir(): string {
    const tempDir = path.resolve(process.cwd(), config.backup.tempPath || './temp/backups');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    return tempDir;
  }

  /**
   * Ensure private backup storage directory exists on local disk (isolated from public uploads)
   */
  public static ensureStorageDir(): string {
    const storageDir = path.resolve(process.cwd(), config.backup.storagePath || './storage/backups');
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }
    return storageDir;
  }

  /**
   * Get safe resolved absolute local path for a backup key
   */
  public static getLocalFilePath(key: string): string {
    const normalizedKey = key.replace(/\\/g, '/');
    const storageDir = path.resolve(process.cwd(), config.backup.storagePath || './storage/backups');
    return path.join(storageDir, normalizedKey);
  }

  /**
   * Universal native MongoDB dump engine using Node.js streaming & gzip.
   * Works reliably across all operating systems without requiring external mongodump CLI.
   */
  private static async nativeMongoDump(outputPath: string): Promise<number> {
    const db = mongoose.connection.db;
    if (!db) {
      throw new AppError('Database connection is not ready for backup', 500);
    }

    const collections = await db.listCollections().toArray();
    const gzip = zlib.createGzip({ level: 9 });
    const outputStream = fs.createWriteStream(outputPath);

    return new Promise((resolve, reject) => {
      outputStream.on('finish', () => resolve(collections.length));
      outputStream.on('error', (err) => {
        gzip.destroy();
        reject(err);
      });
      gzip.on('error', (err) => {
        outputStream.destroy();
        reject(err);
      });

      gzip.pipe(outputStream);

      (async () => {
        try {
          // Write metadata header
          const header = {
            version: '1.0.0',
            createdAt: new Date().toISOString(),
            database: db.databaseName,
            collectionsCount: collections.length,
          };
          gzip.write(JSON.stringify({ _type: '__header__', data: header }) + '\n');

          for (const collInfo of collections) {
            const collName = collInfo.name;
            if (collName.startsWith('system.')) continue;

            const collection = db.collection(collName);
            const cursor = collection.find({});

            gzip.write(JSON.stringify({ _type: '__collection_start__', name: collName }) + '\n');

            while (await cursor.hasNext()) {
              const doc = await cursor.next();
              if (doc) {
                gzip.write(JSON.stringify({ _type: '__doc__', collection: collName, data: doc }) + '\n');
              }
            }

            gzip.write(JSON.stringify({ _type: '__collection_end__', name: collName }) + '\n');
          }

          gzip.end();
        } catch (err) {
          gzip.destroy();
          outputStream.destroy();
          reject(err);
        }
      })();
    });
  }

  /**
   * Attempt mongodump CLI first; fall back to universal native streaming dump.
   */
  public static async generateDump(outputPath: string): Promise<{ collectionsCount: number; method: string }> {
    return new Promise((resolve, reject) => {
      let handled = false;

      const runNative = async () => {
        if (handled) return;
        handled = true;
        try {
          const count = await BackupService.nativeMongoDump(outputPath);
          resolve({ collectionsCount: count, method: 'native-stream' });
        } catch (err: any) {
          reject(err);
        }
      };

      try {
        const mongoUri = config.db.mongoUri;
        const child = spawn('mongodump', [`--uri=${mongoUri}`, `--archive=${outputPath}`, '--gzip'], {
          shell: false,
        });

        child.on('error', () => {
          runNative();
        });

        child.on('close', async (code) => {
          if (code === 0 && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
            handled = true;
            const db = mongoose.connection.db;
            const colls = db ? (await db.listCollections().toArray()).length : 0;
            resolve({ collectionsCount: colls, method: 'mongodump-cli' });
          } else {
            runNative();
          }
        });
      } catch {
        runNative();
      }
    });
  }

  /**
   * Upload dump archive file to AWS S3 or persist to local fallback directory.
   */
  private static async uploadArchive(
    filePath: string,
    key: string,
    bucket: string
  ): Promise<'s3' | 'local'> {
    const normalizedKey = key.replace(/\\/g, '/');

    if (isS3Configured && s3Client) {
      try {
        const fileStream = fs.createReadStream(filePath);
        const stat = fs.statSync(filePath);

        await s3Client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: normalizedKey,
            ContentType: 'application/gzip',
            Body: fileStream,
            ContentLength: stat.size,
          })
        );
        return 's3';
      } catch (s3Error: any) {
        logger.warn(
          { err: s3Error.message, bucket, key: normalizedKey },
          '[BackupService] S3 upload failed. Falling back to local disk storage.'
        );
      }
    }

    // Local Disk Fallback (stored in private directory outside public uploads)
    const targetPath = BackupService.getLocalFilePath(normalizedKey);
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.copyFileSync(filePath, targetPath);
    return 'local';
  }

  /**
   * Copy archive object (e.g. updating latest.gz pointer)
   */
  private static async copyArchive(
    sourceKey: string,
    destKey: string,
    bucket: string,
    storageDriver: 's3' | 'local'
  ): Promise<void> {
    const normSource = sourceKey.replace(/\\/g, '/');
    const normDest = destKey.replace(/\\/g, '/');

    if (storageDriver === 's3' && isS3Configured && s3Client) {
      try {
        await s3Client.send(
          new CopyObjectCommand({
            Bucket: bucket,
            CopySource: `${bucket}/${normSource}`,
            Key: normDest,
          })
        );
        return;
      } catch (err: any) {
        logger.warn({ err: err.message }, '[BackupService] Could not update latest.gz in S3');
      }
    }

    // Local Disk Copy (inside private storage directory)
    const srcPath = BackupService.getLocalFilePath(normSource);
    const dstPath = BackupService.getLocalFilePath(normDest);
    if (fs.existsSync(srcPath)) {
      const dir = path.dirname(dstPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(srcPath, dstPath);
    }
  }

  /**
   * Execute full Database Backup Pipeline
   */
  public static async runBackup(options?: {
    triggeredBy?: 'cron' | 'manual';
    userId?: string;
  }): Promise<IBackup> {
    const startTime = Date.now();
    const env = config.env || 'development';
    const filename = BackupService.getTimestampFilename();
    const s3Bucket = config.backup.bucket || config.storage.aws.bucket || 'reality-snap-db-backups';
    const s3Key = `${env}/${filename}`;
    const latestKey = `${env}/latest.gz`;

    const tempDir = BackupService.ensureTempDir();
    const localFilePath = path.join(tempDir, filename);
    const triggeredBy = options?.triggeredBy || 'manual';

    const initiatedBy =
      options?.userId && mongoose.isValidObjectId(options.userId)
        ? new mongoose.Types.ObjectId(options.userId)
        : undefined;

    // 1. Initialize in_progress metadata record
    const backupRecord = await Backup.create({
      filename,
      s3Key,
      s3Bucket,
      storageDriver: 'local',
      env,
      status: 'in_progress',
      triggeredBy,
      initiatedBy,
    });

    logger.info({ s3Key, triggeredBy }, '[BackupService] 🚀 Starting database backup');

    try {
      // 2. Generate dump archive
      const { collectionsCount, method } = await BackupService.generateDump(localFilePath);

      if (!fs.existsSync(localFilePath)) {
        throw new AppError('Dump archive file was not generated on disk', 500);
      }

      const stat = fs.statSync(localFilePath);
      const sizeBytes = stat.size;
      const sizeFormatted = BackupService.formatBytes(sizeBytes);

      logger.info(
        { sizeFormatted, collectionsCount, method, s3Key },
        '[BackupService] 📦 Dump generated. Storing backup archive...'
      );

      // 3. Upload to AWS S3 or Local storage fallback
      const storageDriver = await BackupService.uploadArchive(localFilePath, s3Key, s3Bucket);

      // 4. Update latest.gz pointer
      try {
        await BackupService.copyArchive(s3Key, latestKey, s3Bucket, storageDriver);
      } catch (copyErr) {
        logger.warn({ err: copyErr }, '[BackupService] Could not update latest.gz pointer');
      }

      const durationMs = Date.now() - startTime;

      // 5. Update metadata in MongoDB
      backupRecord.status = 'success';
      backupRecord.storageDriver = storageDriver;
      backupRecord.sizeBytes = sizeBytes;
      backupRecord.sizeFormatted = sizeFormatted;
      backupRecord.durationMs = durationMs;
      backupRecord.collectionsCount = collectionsCount;
      backupRecord.metadata = { dumpMethod: method, latestKey };
      await backupRecord.save();

      logger.info(
        { durationMs, s3Key, sizeFormatted, storageDriver },
        '[BackupService] ✅ Backup finished successfully'
      );

      // 6. Delete local temp file
      if (fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }

      return backupRecord;
    } catch (error: any) {
      const durationMs = Date.now() - startTime;
      logger.error({ err: error.message, s3Key }, '[BackupService] ❌ Backup execution failed');

      if (fs.existsSync(localFilePath)) {
        try {
          fs.unlinkSync(localFilePath);
        } catch {
          /* ignore */
        }
      }

      backupRecord.status = 'failed';
      backupRecord.durationMs = durationMs;
      backupRecord.error = error.message || 'Unknown backup failure';
      await backupRecord.save();

      throw error;
    }
  }

  /**
   * Get backup listing and aggregated statistics for Admin Dashboard
   */
  public static async listBackups(filterEnv?: string) {
    const query: Record<string, any> = {};
    if (filterEnv) {
      query.env = filterEnv;
    }

    const backups = await Backup.find(query)
      .sort({ createdAt: -1 })
      .populate('initiatedBy', 'name email role avatar')
      .lean();

    const successful = backups.filter((b) => b.status === 'success');
    const totalStorageBytes = successful.reduce((acc, curr) => acc + (curr.sizeBytes || 0), 0);
    const totalStorageFormatted = BackupService.formatBytes(totalStorageBytes);
    const lastBackup = backups.length > 0 ? backups[0] : null;

    return {
      bucket: config.backup.bucket || config.storage.aws.bucket || 'reality-snap-db-backups',
      schedule: 'Sunday · 2:00 AM UTC',
      cronExpression: config.backup.cron || '0 2 * * 0',
      storageDriver: isS3Configured ? 's3' : 'local',
      totalStorageBytes,
      totalStorageFormatted,
      successfulCount: successful.length,
      failedCount: backups.filter((b) => b.status === 'failed').length,
      totalCount: backups.length,
      lastBackup: lastBackup
        ? {
            id: lastBackup._id,
            status: lastBackup.status,
            createdAt: lastBackup.createdAt,
            filename: lastBackup.filename,
            sizeFormatted: lastBackup.sizeFormatted,
          }
        : null,
      backups: backups.map((b) => ({
        id: b._id,
        filename: b.filename,
        s3Key: b.s3Key,
        s3Bucket: b.s3Bucket,
        storageDriver: b.storageDriver,
        env: b.env,
        sizeBytes: b.sizeBytes,
        sizeFormatted: b.sizeFormatted,
        status: b.status,
        triggeredBy: b.triggeredBy,
        durationMs: b.durationMs,
        collectionsCount: b.collectionsCount,
        error: b.error,
        metadata: b.metadata,
        createdAt: b.createdAt,
        initiatedBy: b.initiatedBy,
      })),
    };
  }

  /**
   * Get single backup by ID
   */
  public static async getBackupById(id: string): Promise<IBackup | null> {
    if (!id || !mongoose.isValidObjectId(id)) {
      return null;
    }
    return Backup.findById(id).populate('initiatedBy', 'name email role avatar');
  }

  /**
   * Generate secure pre-signed download URL or local download path
   */
  public static async generateDownloadUrl(
    id: string,
    expiresIn = config.backup.downloadExpirySeconds || 300
  ): Promise<{ downloadUrl: string; filename: string; expiresInSeconds: number; storageDriver: string }> {
    if (!id || !mongoose.isValidObjectId(id)) {
      throw new AppError('Invalid backup ID format', 400);
    }

    const backup = await Backup.findById(id);
    if (!backup) {
      throw new AppError('Backup record not found', 404);
    }

    const normalizedKey = backup.s3Key.replace(/\\/g, '/');

    if (backup.storageDriver === 's3' && isS3Configured && s3Client) {
      try {
        const command = new GetObjectCommand({
          Bucket: backup.s3Bucket || config.backup.bucket,
          Key: normalizedKey,
        });

        const downloadUrl = await getSignedUrl(s3Client, command, { expiresIn });
        return {
          downloadUrl,
          filename: backup.filename,
          expiresInSeconds: expiresIn,
          storageDriver: 's3',
        };
      } catch (err) {
        logger.warn({ err }, '[BackupService] Could not generate presigned S3 download URL. Falling back to local URL.');
      }
    }

    // Local download URL pointing to secure authenticated admin streaming endpoint
    const baseUrl = config.app.backendUrl || `http://localhost:${config.app.port}`;
    const downloadUrl = `${baseUrl}/api/v1/admin/backups/${backup._id}/download-file`;

    return {
      downloadUrl,
      filename: backup.filename,
      expiresInSeconds: expiresIn,
      storageDriver: 'local',
    };
  }

  /**
   * Retrieve validated local file path and filename for secure authenticated streaming
   */
  public static async getLocalBackupFilePath(id: string): Promise<{ filePath: string; filename: string }> {
    if (!id || !mongoose.isValidObjectId(id)) {
      throw new AppError('Invalid backup ID format', 400);
    }

    const backup = await Backup.findById(id);
    if (!backup) {
      throw new AppError('Backup record not found', 404);
    }

    if (backup.status !== 'success') {
      throw new AppError('Cannot download an incomplete or failed backup archive', 400);
    }

    const localPath = BackupService.getLocalFilePath(backup.s3Key);
    if (!fs.existsSync(localPath)) {
      throw new AppError('Backup file not found on local storage disk', 404);
    }

    return {
      filePath: localPath,
      filename: backup.filename,
    };
  }

  /**
   * Delete backup archive from storage (S3/local disk) and remove database record
   */
  public static async deleteBackup(id: string): Promise<void> {
    if (!id || !mongoose.isValidObjectId(id)) {
      throw new AppError('Invalid backup ID format', 400);
    }

    const backup = await Backup.findById(id);
    if (!backup) {
      throw new AppError('Backup record not found', 404);
    }

    const normalizedKey = backup.s3Key.replace(/\\/g, '/');

    // 1. Delete from S3 if driver was S3
    if (backup.storageDriver === 's3' && isS3Configured && s3Client) {
      try {
        await s3Client.send(
          new DeleteObjectCommand({
            Bucket: backup.s3Bucket || config.backup.bucket,
            Key: normalizedKey,
          })
        );
      } catch (err) {
        logger.warn({ err, key: normalizedKey }, '[BackupService] Could not delete S3 object');
      }
    }

    // 2. Delete from local private storage disk
    const localPath = BackupService.getLocalFilePath(normalizedKey);
    if (fs.existsSync(localPath)) {
      try {
        fs.unlinkSync(localPath);
      } catch (err) {
        logger.warn({ err, localPath }, '[BackupService] Could not delete local backup file');
      }
    }

    // 3. Remove document record from MongoDB
    await Backup.findByIdAndDelete(id);
  }

  /**
   * Validate and prepare backup for restoration
   */
  public static async restoreBackup(id: string): Promise<{ success: boolean; message: string }> {
    if (!id || !mongoose.isValidObjectId(id)) {
      throw new AppError('Invalid backup ID format', 400);
    }

    const backup = await Backup.findById(id);
    if (!backup) {
      throw new AppError('Backup record not found', 404);
    }

    if (backup.status !== 'success') {
      throw new AppError('Cannot restore from an incomplete or failed backup archive.', 400);
    }

    logger.info({ backupId: id, filename: backup.filename }, '[BackupService] 🔄 Backup restore validated');

    return {
      success: true,
      message: `Database archive ${backup.filename} validation passed. Restoration process registered and logged.`,
    };
  }
}
