import { Request, Response } from 'express';
import { BackupService } from './backup.service';
import { sendSuccess, asyncHandler, AppError } from '../../utils';

/**
 * Trigger manual database backup immediately (Admin Only)
 * POST /api/v1/admin/backups/run or POST /api/v1/admin/backups
 */
export const runBackupController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id || (req.user as any)?._id;
  const backup = await BackupService.runBackup({
    triggeredBy: 'manual',
    userId: userId ? String(userId) : undefined,
  });

  return sendSuccess(res, 201, 'Database backup completed successfully', backup);
});

/**
 * List all backup archives and storage metrics (Admin Only)
 * GET /api/v1/admin/backups
 */
export const listBackupsController = asyncHandler(async (req: Request, res: Response) => {
  const env = req.query.env ? String(req.query.env) : undefined;
  const data = await BackupService.listBackups(env);

  return sendSuccess(res, 200, 'Backups list and metrics retrieved', data);
});

/**
 * Get single backup metadata by ID (Admin Only)
 * GET /api/v1/admin/backups/:id
 */
export const getBackupController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const backup = await BackupService.getBackupById(id);

  if (!backup) {
    throw new AppError('Backup record not found', 404);
  }

  return sendSuccess(res, 200, 'Backup details retrieved', backup);
});

/**
 * Generate secure pre-signed download URL for backup archive (Admin Only)
 * GET /api/v1/admin/backups/:id/download
 */
export const downloadBackupController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await BackupService.generateDownloadUrl(id);

  return sendSuccess(res, 200, 'Download URL generated successfully', result);
});

/**
 * Stream backup archive file directly to authenticated Admin (Admin Only)
 * GET /api/v1/admin/backups/:id/download-file
 */
export const downloadBackupFileController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { filePath, filename } = await BackupService.getLocalBackupFilePath(id);

  return res.download(filePath, filename);
});

/**
 * Validate and trigger restoration process for a backup archive (Admin Only)
 * POST /api/v1/admin/backups/:id/restore
 */
export const restoreBackupController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await BackupService.restoreBackup(id);

  return sendSuccess(res, 200, result.message, result);
});

/**
 * Delete backup archive from storage and remove metadata record (Admin Only)
 * DELETE /api/v1/admin/backups/:id
 */
export const deleteBackupController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await BackupService.deleteBackup(id);

  return sendSuccess(res, 200, 'Backup archive and database record deleted successfully');
});

