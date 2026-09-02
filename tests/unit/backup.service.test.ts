import fs from 'fs';
import path from 'path';
import mongoose, { Types } from 'mongoose';
import { BackupService } from '../../src/modules/backup/backup.service';
import { Backup } from '../../src/modules/backup/backup.model';
import { config } from '../../src/config/env.config';
import { AppError } from '../../src/utils';

// Mock mongoose Backup model
jest.mock('../../src/modules/backup/backup.model');

describe('Unit: BackupService & Storage Isolation (CRIT-01)', () => {
  const dummyBackupId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Storage Path Isolation', () => {
    it('should resolve local storage file path inside private storage directory and NOT inside public uploads', () => {
      const key = 'production/2026-09-02_120000.gz';
      const localPath = BackupService.getLocalFilePath(key);

      expect(localPath).toContain('storage');
      expect(localPath).toContain('backups');
      expect(localPath).not.toContain(path.join(process.cwd(), config.storage.uploadDir, 'backups'));
      expect(localPath.endsWith(path.join('production', '2026-09-02_120000.gz'))).toBe(true);
    });

    it('should ensure storage directory exists on local disk', () => {
      const storageDir = BackupService.ensureStorageDir();
      expect(fs.existsSync(storageDir)).toBe(true);
      expect(storageDir).not.toContain(config.storage.uploadDir);
    });
  });

  describe('Download URL Generation (CRIT-01 Security Fix)', () => {
    it('should return secure authenticated admin download route for local backups, not public static /uploads URL', async () => {
      const mockBackupDoc = {
        _id: dummyBackupId,
        filename: '2026-09-02_120000.gz',
        s3Key: 'development/2026-09-02_120000.gz',
        storageDriver: 'local',
        status: 'success',
      };

      (Backup.findById as jest.Mock).mockResolvedValue(mockBackupDoc);

      const result = await BackupService.generateDownloadUrl(dummyBackupId);

      expect(result.storageDriver).toBe('local');
      expect(result.downloadUrl).toContain(`/api/v1/admin/backups/${dummyBackupId}/download-file`);
      expect(result.downloadUrl).not.toContain('/uploads/');
      expect(result.downloadUrl).not.toContain('/backups/development/');
    });

    it('should throw 404 if backup record does not exist when generating download URL', async () => {
      (Backup.findById as jest.Mock).mockResolvedValue(null);

      await expect(BackupService.generateDownloadUrl(dummyBackupId)).rejects.toThrow(
        new AppError('Backup record not found', 404)
      );
    });

    it('should throw 400 for invalid backup ID format', async () => {
      await expect(BackupService.generateDownloadUrl('invalid-mongo-id')).rejects.toThrow(
        new AppError('Invalid backup ID format', 400)
      );
    });
  });

  describe('Local File Path Resolution for Authenticated Streaming', () => {
    it('should throw 400 if backup status is not success', async () => {
      const mockBackupDoc = {
        _id: dummyBackupId,
        filename: 'failed_backup.gz',
        s3Key: 'development/failed_backup.gz',
        storageDriver: 'local',
        status: 'failed',
      };

      (Backup.findById as jest.Mock).mockResolvedValue(mockBackupDoc);

      await expect(BackupService.getLocalBackupFilePath(dummyBackupId)).rejects.toThrow(
        new AppError('Cannot download an incomplete or failed backup archive', 400)
      );
    });

    it('should throw 404 if physical backup file does not exist on disk', async () => {
      const mockBackupDoc = {
        _id: dummyBackupId,
        filename: 'nonexistent.gz',
        s3Key: 'development/nonexistent_file_xyz.gz',
        storageDriver: 'local',
        status: 'success',
      };

      (Backup.findById as jest.Mock).mockResolvedValue(mockBackupDoc);

      await expect(BackupService.getLocalBackupFilePath(dummyBackupId)).rejects.toThrow(
        new AppError('Backup file not found on local storage disk', 404)
      );
    });

    it('should return local file path and filename when file exists', async () => {
      const key = 'test-env/test-backup-stream.gz';
      const fullPath = BackupService.getLocalFilePath(key);
      const dir = path.dirname(fullPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(fullPath, 'dummy backup data stream');

      const mockBackupDoc = {
        _id: dummyBackupId,
        filename: 'test-backup-stream.gz',
        s3Key: key,
        storageDriver: 'local',
        status: 'success',
      };

      (Backup.findById as jest.Mock).mockResolvedValue(mockBackupDoc);

      const result = await BackupService.getLocalBackupFilePath(dummyBackupId);
      expect(result.filePath).toBe(fullPath);
      expect(result.filename).toBe('test-backup-stream.gz');

      // Cleanup
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    });
  });

  describe('Safe Local Backup Deletion', () => {
    it('should remove file from private storage disk and delete MongoDB document', async () => {
      const key = 'test-env/test-delete.gz';
      const fullPath = BackupService.getLocalFilePath(key);
      const dir = path.dirname(fullPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(fullPath, 'temp data');

      const mockBackupDoc = {
        _id: dummyBackupId,
        s3Key: key,
        storageDriver: 'local',
      };

      (Backup.findById as jest.Mock).mockResolvedValue(mockBackupDoc);
      (Backup.findByIdAndDelete as jest.Mock).mockResolvedValue(mockBackupDoc);

      await BackupService.deleteBackup(dummyBackupId);

      expect(fs.existsSync(fullPath)).toBe(false);
      expect(Backup.findByIdAndDelete).toHaveBeenCalledWith(dummyBackupId);
    });
  });
});
