import { Router } from 'express';
import { getDashboardAnalyticsController } from './analytics.controller';
import { authenticate } from '../../middlewares';

const router = Router();

router.use(authenticate);
router.get('/', getDashboardAnalyticsController);
router.get('/dashboard', getDashboardAnalyticsController);

export const analyticsRoutes = router;

