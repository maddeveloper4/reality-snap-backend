import { Router } from 'express';
import { getDashboardAnalyticsController } from './analytics.controller';
import { authenticate } from '../../middlewares';

const router = Router();

router.use(authenticate);
router.get('/dashboard', getDashboardAnalyticsController);

export const analyticsRoutes = router;
