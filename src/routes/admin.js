const router = require('express').Router();
const { getDashboard, getUsers, updateUser, toggleUserStatus, deleteUser, getModerationQueue, moderateProperty, toggleVerifiedBadge, bulkApprove, getRevenue, getSubscriptions, getPlatformAnalytics, getAuditLogs, manageHomepageBanners, manageSEO, exportData } = require('../controllers/adminController');
const { listEntities, getEntity, updateEntity, deleteEntity } = require('../controllers/adminEntityController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin', 'moderator', 'content_manager'));

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.put('/users/:id', updateUser);
router.put('/users/:id/toggle-status', toggleUserStatus);
router.delete('/users/:id', authorize('admin'), deleteUser);
router.get('/moderation-queue', getModerationQueue);
router.put('/moderate/:id', moderateProperty);
router.put('/verify-badge/:id', toggleVerifiedBadge);
router.post('/bulk-approve', bulkApprove);
router.get('/revenue', getRevenue);
router.get('/subscriptions', getSubscriptions);
router.get('/analytics', getPlatformAnalytics);
router.get('/audit-logs', authorize('admin'), getAuditLogs);
router.post('/banners', manageHomepageBanners);
router.post('/seo', manageSEO);
router.get('/export', authorize('admin'), exportData);

// Admin-scoped entity CRUD: properties | projects | vendors | builders.
// Mutations are admin-only; moderators/content managers keep read access.
router.get('/entities/:type', listEntities);
router.get('/entities/:type/:id', getEntity);
router.put('/entities/:type/:id', authorize('admin'), updateEntity);
router.delete('/entities/:type/:id', authorize('admin'), deleteEntity);

module.exports = router;
