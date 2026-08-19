import { Router } from 'express';
import {
  getDashboardAnalyticsController,
  getLocalityHotspotsController,
} from './analytics.controller';
import { authenticate, cacheResponse } from '../../middlewares';

const router = Router();

// Public Map Analytics & Hotspots Heatmap Layer (60s TTL cache)
router.get('/hotspots', cacheResponse('property:list', 60), getLocalityHotspotsController);

// Authenticated User & Admin Dashboard Analytics
router.get('/', authenticate, getDashboardAnalyticsController);
router.get('/dashboard', authenticate, getDashboardAnalyticsController);

export const analyticsRoutes = router;

