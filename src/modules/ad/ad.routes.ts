import { Router } from 'express';
import {
  getActiveAdsController,
  recordAdClickController,
  recordAdImpressionController,
  recordBatchImpressionsController,
  recordCreativeClickController,
  recordCreativeImpressionController,
  getSponsoredListingsController,
  createAdController,
  getMyAdsController,
  getAdByIdController,
  updateAdStatusController,
  updateAdController,
  deleteAdController,
  getAdAnalyticsController,
  addCreativeController,
  updateCreativeController,
  deleteCreativeController,
  getABTestResultsController,
  getAdminAdOverviewController,
} from './ad.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createAdSchema,
  updateAdSchema,
  updateAdStatusSchema,
  activeAdsQuerySchema,
  myAdsQuerySchema,
  adImpressionBatchSchema,
  addCreativeSchema,
  updateCreativeSchema,
  sponsoredListingsQuerySchema,
} from './ad.validator';

const router = Router();

// Public Banner & Sponsored Listing Routes
router.get(
  '/active',
  validateRequest({ query: activeAdsQuerySchema }),
  cacheResponse('ad:active', 120),
  getActiveAdsController
);

router.get(
  '/sponsored-listings',
  validateRequest({ query: sponsoredListingsQuerySchema }),
  cacheResponse('ad:sponsored', 120),
  getSponsoredListingsController
);

// Tracking Beacons (Ad & Creative Variant)
router.post('/:id/click', recordAdClickController);
router.post('/:id/impression', recordAdImpressionController);
router.post(
  '/impressions/batch',
  validateRequest({ body: adImpressionBatchSchema }),
  recordBatchImpressionsController
);
router.post('/:id/creatives/:creativeId/click', recordCreativeClickController);
router.post('/:id/creatives/:creativeId/impression', recordCreativeImpressionController);

// Authenticated Advertiser Routes
router.get('/my-ads', authenticate, validateRequest({ query: myAdsQuerySchema }), getMyAdsController);

// Admin Overview
router.get(
  '/admin/overview',
  authenticate,
  authorizeRoles('admin'),
  getAdminAdOverviewController
);

// Ad Campaign Details & Analytics
router.get('/:id', authenticate, getAdByIdController);
router.get('/:id/analytics', authenticate, getAdAnalyticsController);
router.get('/:id/ab-test', authenticate, getABTestResultsController);

// Ad Campaign Lifecycle Management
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

// A/B Test Creative Variant Sub-resources
router.post(
  '/:id/creatives',
  authenticate,
  validateRequest({ body: addCreativeSchema }),
  addCreativeController
);

router.patch(
  '/:id/creatives/:creativeId',
  authenticate,
  validateRequest({ body: updateCreativeSchema }),
  updateCreativeController
);

router.delete('/:id/creatives/:creativeId', authenticate, deleteCreativeController);

export const adRoutes = router;
