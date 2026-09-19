import { Router } from 'express';
import {
  createArticleController,
  getArticlesController,
  getArticleBySlugController,
  downloadArticlePdfController,
  getFeaturedArticlesController,
  getTrendingArticlesController,
  getMagazineCategoriesController,
  createCategoryController,
  updateCategoryController,
  deleteCategoryController,
  toggleArticleLikeController,
  publishArticleController,
  suggestLocationsController,
  getPopularLocalitiesController,
  updateArticleController,
  deleteArticleController,
} from './content.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse, optionalAuth } from '../../middlewares';
import {
  createArticleSchema,
  updateArticleSchema,
  articleQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from './content.validator';

const router = Router();

// Location routes
router.get('/locations/suggest', cacheResponse('content:location', 600), suggestLocationsController);
router.get('/locations/popular', cacheResponse('content:location', 600), getPopularLocalitiesController);

// Magazine & Content featured / trending / categories sub-routes (Must precede `/:slug`)
router.get('/featured', cacheResponse('content:featured', 300), getFeaturedArticlesController);
router.get('/trending', cacheResponse('content:trending', 300), getTrendingArticlesController);
router.get('/categories', cacheResponse('content:categories', 600), getMagazineCategoriesController);

// Category Admin CRUD
router.post(
  '/categories',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: createCategorySchema }),
  createCategoryController
);

router.patch(
  '/categories/:id',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: updateCategorySchema }),
  updateCategoryController
);

router.delete(
  '/categories/:id',
  authenticate,
  authorizeRoles('admin'),
  deleteCategoryController
);

// Toggle like on article
router.post('/:id/like', authenticate, toggleArticleLikeController);

// Main articles feed & detail
router.get('/', cacheResponse('content:article', 300), validateRequest({ query: articleQuerySchema }), getArticlesController);
router.get('/:slug/pdf', downloadArticlePdfController);
router.get('/:slug', optionalAuth, cacheResponse('content:article', 300), getArticleBySlugController);

// Admin management routes
router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: createArticleSchema }),
  createArticleController
);

router.post(
  '/:id/publish',
  authenticate,
  authorizeRoles('admin'),
  publishArticleController
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: updateArticleSchema }),
  updateArticleController
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: updateArticleSchema }),
  updateArticleController
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  deleteArticleController
);

export const contentRoutes = router;

