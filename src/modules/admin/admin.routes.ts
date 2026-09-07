import { Router } from 'express';
import {
  getDashboardStatsController,
  getModerationQueueController,
  verifyPropertyController,
  toggleVerifyBadgeController,
  bulkApprovePropertiesController,
  getRevenueReportController,
  getExportDataController,
  getAuditLogsController,
  listPendingKYCController,
  approveKYCController,
  rejectKYCController,
  getSubscriptionsController,
  manageBannersController,
  manageSEOController,
  listEntitiesController,
  getEntityController,
  updateEntityController,
  deleteEntityController,
  listRolesController,
  getRoleByIdController,
  createRoleController,
  updateRoleController,
  deleteRoleController,
  assignRoleController,
} from './admin.controller';
import { authenticate, authorizeRoles } from '../../middlewares';
import { backupRoutes } from '../backup/backup.routes';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

// Database Backup Management Routes
router.use('/backups', backupRoutes);

router.get('/dashboard-stats', getDashboardStatsController);
router.get('/moderation-queue', getModerationQueueController);
router.get('/reported-entities', getModerationQueueController);
router.patch('/properties/:propertyId/verify', verifyPropertyController);
router.put('/users/:userId/verify-badge', toggleVerifyBadgeController);
router.post('/bulk-approve', bulkApprovePropertiesController);
router.get('/revenue', getRevenueReportController);
router.get('/export', getExportDataController);
router.get('/audit-logs', getAuditLogsController);
router.get('/kyc/pending', listPendingKYCController);
router.patch('/kyc/:id/approve', approveKYCController);
router.patch('/kyc/:id/reject', rejectKYCController);
router.get('/subscriptions', getSubscriptionsController);
router.post('/banners', manageBannersController);
router.post('/seo', manageSEOController);

// Granular RBAC Role Management Routes
router.get('/roles', listRolesController);
router.post('/roles', createRoleController);
router.get('/roles/:id', getRoleByIdController);
router.put('/roles/:id', updateRoleController);
router.delete('/roles/:id', deleteRoleController);
router.post('/users/:userId/assign-role', assignRoleController);

// Entity Management Routes
router.get('/entities/:type', listEntitiesController);
router.get('/entities/:type/:id', getEntityController);
router.put('/entities/:type/:id', updateEntityController);
router.delete('/entities/:type/:id', deleteEntityController);

export const adminRoutes = router;

