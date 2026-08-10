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
} from './admin.controller';
import { authenticate, authorizeRoles } from '../../middlewares';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/dashboard-stats', getDashboardStatsController);
router.get('/moderation-queue', getModerationQueueController);
router.patch('/properties/:propertyId/verify', verifyPropertyController);
router.put('/users/:userId/verify-badge', toggleVerifyBadgeController);
router.post('/bulk-approve', bulkApprovePropertiesController);
router.get('/revenue', getRevenueReportController);
router.get('/export', getExportDataController);
router.get('/audit-logs', getAuditLogsController);

export const adminRoutes = router;
