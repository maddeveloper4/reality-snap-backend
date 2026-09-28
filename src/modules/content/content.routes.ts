import { Router, Request, Response, NextFunction } from 'express';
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
  getAllCitiesController,
  updateArticleController,
  deleteArticleController,
  importPdfController,
} from './content.controller';
import {
  authenticate,
  authorizeRoles,
  validateRequest,
  cacheResponse,
  optionalAuth,
  uploadDocumentMemory,
} from '../../middlewares';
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
router.get('/locations/cities', cacheResponse('content:location', 600), getAllCitiesController);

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

// PDF Import to HTML for Rich Text Editor
const pdfUploadMiddleware = (req: Request, res: Response, next: NextFunction) => {
  uploadDocumentMemory.any()(req, res, (err: any) => {
    if (err) return next(err);
    if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
      req.file = req.files[0];
    }
    next();
  });
};

router.post(
  '/import-pdf',
  authenticate,
  authorizeRoles('admin'),
  pdfUploadMiddleware,
  importPdfController
);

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

