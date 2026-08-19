import { Router } from 'express';
import {
  getDashboardAnalyticsController,
  getLocalityHotspotsController,
  getLocalityForecastController,
} from './analytics.controller';
import { authenticate, cacheResponse } from '../../middlewares';

const router = Router();

// Public Map Analytics & Hotspots Heatmap Layer (60s TTL cache)
router.get('/hotspots', cacheResponse('property:list', 60), getLocalityHotspotsController);

// Predictive Locality Appreciation Forecast (60s TTL cache)
router.get('/forecast/:locality', cacheResponse('property:list', 60), getLocalityForecastController);

// Authenticated User & Admin Dashboard Analytics
router.get('/', authenticate, getDashboardAnalyticsController);
router.get('/dashboard', authenticate, getDashboardAnalyticsController);

export const analyticsRoutes = router;

