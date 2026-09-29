import { Router } from 'express';
import { healthRoutes } from '../modules/health';
import { authRoutes } from '../modules/auth/auth.routes';
import { userRoutes } from '../modules/user/user.routes';
import { propertyRoutes } from '../modules/property/property.routes';
import { builderRoutes } from '../modules/builder/builder.routes';
import { projectRoutes } from '../modules/project/project.routes';
import { vendorRoutes } from '../modules/vendor/vendor.routes';
import { agentRoutes } from '../modules/agent/agent.routes';
import { leadRoutes } from '../modules/lead/lead.routes';
import { auctionRoutes } from '../modules/auction/auction.routes';
import { paymentRoutes } from '../modules/payment/payment.routes';
import { reviewRoutes } from '../modules/review/review.routes';
import { contentRoutes } from '../modules/content/content.routes';
import { notificationRoutes } from '../modules/notification/notification.routes';
import { adminRoutes } from '../modules/admin/admin.routes';

// Newly Ported Feature Modules
import { aiRoutes } from '../modules/ai/ai.routes';
import { searchRoutes, savedSearchRoutes, comparisonRoutes } from '../modules/search/search.routes';
import { analyticsRoutes } from '../modules/analytics/analytics.routes';
import { uploadRoutes } from '../modules/upload/upload.routes';
import { newsletterRoutes } from '../modules/newsletter';
import { supportRoutes } from '../modules/support';
import { chatRoutes } from '../modules/chat';
import { adRoutes } from '../modules/ad/ad.routes';
import { backupRoutes } from '../modules/backup/backup.routes';
import { qaRoutes } from '../modules/qa';
import { roleRoutes } from '../modules/role/role.routes';
import { requirementRoutes } from '../modules/requirement/requirement.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/roles', roleRoutes);
apiRouter.use('/admin/roles', roleRoutes);
apiRouter.use('/properties', propertyRoutes);
apiRouter.use('/builders', builderRoutes);
apiRouter.use('/projects', projectRoutes);
apiRouter.use('/vendors', vendorRoutes);
apiRouter.use('/agents', agentRoutes);
apiRouter.use('/leads', leadRoutes);
apiRouter.use('/auctions', auctionRoutes);
apiRouter.use('/payments', paymentRoutes);
apiRouter.use('/reviews', reviewRoutes);
apiRouter.use('/qa', qaRoutes);
apiRouter.use('/content', contentRoutes);
apiRouter.use('/magazine', contentRoutes);
apiRouter.use('/notifications', notificationRoutes);
apiRouter.use('/requirements', requirementRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/admin/backups', backupRoutes);

// Mount New Parity Routes
apiRouter.use('/ai', aiRoutes);
apiRouter.use('/search', searchRoutes);
apiRouter.use('/saved-searches', savedSearchRoutes);
apiRouter.use('/comparisons', comparisonRoutes);
apiRouter.use('/analytics', analyticsRoutes);
apiRouter.use('/uploads', uploadRoutes);
apiRouter.use('/upload', uploadRoutes);
apiRouter.use('/newsletter', newsletterRoutes);
apiRouter.use('/support', supportRoutes);
apiRouter.use('/chat', chatRoutes);
apiRouter.use('/ads', adRoutes);
apiRouter.use('/backups', backupRoutes);

export const router = apiRouter;

