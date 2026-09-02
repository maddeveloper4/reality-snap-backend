import { Router } from 'express';
import {
  runBackupController,
  listBackupsController,
  getBackupController,
  downloadBackupController,
  downloadBackupFileController,
  restoreBackupController,
  deleteBackupController,
} from './backup.controller';
import { authenticate, authorizeRoles } from '../../middlewares';

const router = Router();

// Strictly protect all backup operations with Admin authentication and role check
router.use(authenticate, authorizeRoles('admin'));

// Admin Backup Endpoints
router.get('/', listBackupsController);
router.post('/', runBackupController);
router.post('/run', runBackupController);
router.get('/:id', getBackupController);
router.get('/:id/download', downloadBackupController);
router.get('/:id/download-file', downloadBackupFileController);
router.post('/:id/restore', restoreBackupController);
router.delete('/:id', deleteBackupController);

export const backupRoutes = router;
