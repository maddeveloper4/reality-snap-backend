import { Router } from 'express';
import {
  createPropertyController,
  getPropertiesController,
  getFeaturedPropertiesController,
  getExploreBundleController,
  getNearbyPropertiesController,
  getMapPropertiesController,
  searchPropertiesByPolygonController,
  comparePropertiesController,
  getLocalityStatsController,
  getMyListingsController,
  getSavedPropertiesController,
  getListingAnalyticsController,
  updateListingStatusController,
  renewPropertyController,
  relistPropertyController,
  getPropertyCompletionController,
  upgradeListingController,
  reportPropertyController,
  getPropertyByIdController,
  updatePropertyController,
  deletePropertyController,
  getTopBanksController,
  getSimilarPropertiesController,
  downloadPropertyBrochureController,
  savePropertyDraftController,
  publishPropertyDraftController,
} from './property.controller';
import { getLocalityHotspotsController } from '../analytics/analytics.controller';
import { topBanksQuerySchema } from '../auction/auction.validator';
import { getQuestionsController, createQuestionController, getQAStatsController } from '../qa';
import { authenticate, optionalAuth, authorizeRoles, validateRequest, cacheResponse, writeRateLimiter } from '../../middlewares';
import { enforceListingQuota } from '../../middlewares/subscription.middleware';
import {
  createPropertySchema,
  updatePropertySchema,
  savePropertyDraftSchema,
  publishPropertySchema,
  propertyQuerySchema,
  savedPropertiesQuerySchema,
  polygonSearchSchema,
  exploreBundleQuerySchema,
  nearbyQuerySchema,
  mapQuerySchema,
  compareQuerySchema,
  updateStatusSchema,
  upgradeTierSchema,
  reportPropertySchema,
} from './property.validator';

const router = Router();

// --- Public Catalogue Endpoints ---
router.get('/', optionalAuth, cacheResponse('property:list', 120), validateRequest({ query: propertyQuerySchema }), getPropertiesController);
router.get('/explore-bundle', cacheResponse('property:explore', 180), validateRequest({ query: exploreBundleQuerySchema }), getExploreBundleController);
router.get('/featured', optionalAuth, cacheResponse('property:list', 120), getFeaturedPropertiesController);
router.get('/nearby', optionalAuth, cacheResponse('property:list', 120), validateRequest({ query: nearbyQuerySchema }), getNearbyPropertiesController);
router.get('/map', optionalAuth, cacheResponse('property:list', 120), validateRequest({ query: mapQuerySchema }), getMapPropertiesController);
router.get('/hotspots', cacheResponse('property:list', 120), getLocalityHotspotsController);
router.post('/search-polygon', optionalAuth, validateRequest({ body: polygonSearchSchema }), searchPropertiesByPolygonController);
router.get('/search-polygon', optionalAuth, validateRequest({ query: polygonSearchSchema }), searchPropertiesByPolygonController);
router.get('/compare', optionalAuth, validateRequest({ query: compareQuerySchema }), comparePropertiesController);
router.get('/locality-stats', cacheResponse('property:list', 300), getLocalityStatsController);

// --- Authenticated User Listings & Saved Properties ---
router.get('/my-listings', authenticate, getMyListingsController);
router.get('/saved', authenticate, validateRequest({ query: savedPropertiesQuerySchema }), getSavedPropertiesController);

// --- Dedicated Status Filter Convenience Endpoints ---
router.get('/sold', optionalAuth, cacheResponse('property:list', 120), (req, res, next) => {
  req.query.status = 'sold';
  return getPropertiesController(req, res, next);
});
router.get('/rented', optionalAuth, cacheResponse('property:list', 120), (req, res, next) => {
  req.query.status = 'rented';
  return getPropertiesController(req, res, next);
});
router.get('/in-auction', optionalAuth, cacheResponse('property:list', 120), (req, res, next) => {
  req.query.status = 'in-auction';
  return getPropertiesController(req, res, next);
});

// Top banks aggregation endpoint
router.get(
  '/top-banks',
  optionalAuth,
  cacheResponse('property:top-banks', 120),
  validateRequest({ query: topBanksQuerySchema }),
  getTopBanksController
);

// Sub-routes must be declared before `/:id`
router.get('/:id/similar', optionalAuth, cacheResponse('property:similar', 120), getSimilarPropertiesController);
router.get('/:id/brochure', downloadPropertyBrochureController);

// User-scoped draft endpoints
router.post(
  '/draft',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: savePropertyDraftSchema }),
  savePropertyDraftController
);

router.put(
  '/draft/:id',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: savePropertyDraftSchema }),
  savePropertyDraftController
);

router.patch(
  '/draft/:id',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: savePropertyDraftSchema }),
  savePropertyDraftController
);

router.get('/:id', optionalAuth, cacheResponse('property:detail', 120), getPropertyByIdController);

router.post(
  '/:id/publish',
  authenticate,
  enforceListingQuota(),
  writeRateLimiter,
  validateRequest({ body: publishPropertySchema }),
  publishPropertyDraftController
);

router.post(
  '/',
  authenticate,
  enforceListingQuota(),
  writeRateLimiter,
  validateRequest({ body: createPropertySchema }),
  createPropertyController
);

router.put(
  '/:id',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: updatePropertySchema }),
  updatePropertyController
);

router.patch(
  '/:id',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: updatePropertySchema }),
  updatePropertyController
);

router.delete('/:id', authenticate, writeRateLimiter, deletePropertyController);

router.get('/:id/analytics', authenticate, getListingAnalyticsController);

router.put(
  '/:id/status',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: updateStatusSchema }),
  updateListingStatusController
);

router.post(
  '/:id/renew',
  authenticate,
  writeRateLimiter,
  renewPropertyController
);

router.post(
  '/:id/relist',
  authenticate,
  writeRateLimiter,
  relistPropertyController
);

router.get(
  '/:id/completion',
  optionalAuth,
  getPropertyCompletionController
);

router.put(
  '/:id/upgrade',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: upgradeTierSchema }),
  upgradeListingController
);

router.post(
  '/:id/report',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: reportPropertySchema }),
  reportPropertyController
);

// --- Property Q&A Integration ---
router.get('/:id/questions', optionalAuth, cacheResponse('qa:list', 120), (req, res, next) => {
  req.query.targetType = 'property';
  req.query.targetId = req.params.id;
  return getQuestionsController(req, res, next);
});

router.post('/:id/questions', authenticate, writeRateLimiter, (req, res, next) => {
  req.body.targetType = 'property';
  req.body.targetId = req.params.id;
  req.body.property = req.params.id;
  return createQuestionController(req, res, next);
});

router.get('/:id/qa-stats', cacheResponse('qa:stats', 300), (req, res, next) => {
  req.params.targetType = 'property';
  req.params.targetId = req.params.id;
  return getQAStatsController(req, res, next);
});

export const propertyRoutes = router;
