import { Router } from 'express';
import {
  getActiveAdsController,
  recordAdClickController,
  recordAdImpressionController,
  recordBatchImpressionsController,
  createAdController,
  getMyAdsController,
  getAdByIdController,
  updateAdStatusController,
  updateAdController,
  deleteAdController,
  getAdAnalyticsController,
} from './ad.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createAdSchema,
  updateAdSchema,
  updateAdStatusSchema,
  activeAdsQuerySchema,
  myAdsQuerySchema,
  adImpressionBatchSchema,
} from './ad.validator';

const router = Router();

// Public banner routes
router.get(
  '/active',
  validateRequest({ query: activeAdsQuerySchema }),
  cacheResponse('ad:active', 120),
  getActiveAdsController
);
router.post('/:id/click', recordAdClickController);
router.post('/:id/impression', recordAdImpressionController);
router.post(
  '/impressions/batch',
  validateRequest({ body: adImpressionBatchSchema }),
  recordBatchImpressionsController
);

// Authenticated advertiser routes
router.get('/my-ads', authenticate, validateRequest({ query: myAdsQuerySchema }), getMyAdsController);
router.get('/:id', authenticate, getAdByIdController);
router.get('/:id/analytics', authenticate, getAdAnalyticsController);

router.post(
  '/',
  authenticate,
  authorizeRoles('agent', 'builder', 'vendor', 'admin'),
  validateRequest({ body: createAdSchema }),
  createAdController
);

router.patch(
  '/:id',
  authenticate,
  validateRequest({ body: updateAdSchema }),
  updateAdController
);

router.patch(
  '/:id/status',
  authenticate,
  validateRequest({ body: updateAdStatusSchema }),
  updateAdStatusController
);

router.delete('/:id', authenticate, deleteAdController);

export const adRoutes = router;
