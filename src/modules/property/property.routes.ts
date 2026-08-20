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
  upgradeListingController,
  reportPropertyController,
  getPropertyByIdController,
  updatePropertyController,
  deletePropertyController,
} from './property.controller';
import { getLocalityHotspotsController } from '../analytics/analytics.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse, writeRateLimiter } from '../../middlewares';
import {
  createPropertySchema,
  updatePropertySchema,
  propertyQuerySchema,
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
router.get('/', cacheResponse('property:list', 120), validateRequest({ query: propertyQuerySchema }), getPropertiesController);
router.get('/explore-bundle', cacheResponse('property:explore', 180), validateRequest({ query: exploreBundleQuerySchema }), getExploreBundleController);
router.get('/featured', cacheResponse('property:list', 120), getFeaturedPropertiesController);
router.get('/nearby', cacheResponse('property:list', 120), validateRequest({ query: nearbyQuerySchema }), getNearbyPropertiesController);
router.get('/map', cacheResponse('property:list', 120), validateRequest({ query: mapQuerySchema }), getMapPropertiesController);
router.get('/hotspots', cacheResponse('property:list', 120), getLocalityHotspotsController);
router.post('/search-polygon', validateRequest({ body: polygonSearchSchema }), searchPropertiesByPolygonController);
router.get('/search-polygon', validateRequest({ query: polygonSearchSchema }), searchPropertiesByPolygonController);
router.get('/compare', validateRequest({ query: compareQuerySchema }), comparePropertiesController);
router.get('/locality-stats', cacheResponse('property:list', 300), getLocalityStatsController);

// --- Authenticated User Listings & Saved Properties ---
router.get('/my-listings', authenticate, getMyListingsController);
router.get('/saved', authenticate, getSavedPropertiesController);

// --- Dedicated Status Filter Convenience Endpoints ---
router.get('/sold', cacheResponse('property:list', 120), (req, res, next) => {
  req.query.status = 'sold';
  return getPropertiesController(req, res, next);
});
router.get('/rented', cacheResponse('property:list', 120), (req, res, next) => {
  req.query.status = 'rented';
  return getPropertiesController(req, res, next);
});
router.get('/in-auction', cacheResponse('property:list', 120), (req, res, next) => {
  req.query.status = 'in-auction';
  return getPropertiesController(req, res, next);
});

// Literal routes must be declared before `/:id`
router.get('/:id', cacheResponse('property:detail', 120), getPropertyByIdController);

router.post(
  '/',
  authenticate,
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

export const propertyRoutes = router;
