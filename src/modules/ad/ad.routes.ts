import { Router } from 'express';
import {
  getActiveAdsController,
  recordAdClickController,
  createAdController,
  getMyAdsController,
  updateAdStatusController,
} from './ad.controller';
import { authenticate, authorizeRoles, cacheResponse } from '../../middlewares';

const router = Router();

// Public banner routes
router.get('/active', cacheResponse('ad:active', 120), getActiveAdsController);
router.post('/:id/click', recordAdClickController);

// Authenticated advertiser routes
router.get('/my-ads', authenticate, getMyAdsController);
router.post(
  '/',
  authenticate,
  authorizeRoles('agent', 'builder', 'vendor', 'admin'),
  createAdController
);
router.patch('/:id/status', authenticate, updateAdStatusController);

export const adRoutes = router;
