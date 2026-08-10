import { Router } from 'express';
import {
  createArticleController,
  getArticlesController,
  getArticleBySlugController,
  publishArticleController,
  suggestLocationsController,
  getPopularLocalitiesController,
  updateArticleController,
} from './content.controller';
import { authenticate, authorizeRoles, validateRequest } from '../../middlewares';
import {
  createArticleSchema,
  updateArticleSchema,
  articleQuerySchema,
} from './content.validator';

const router = Router();

// Location routes
router.get('/locations/suggest', suggestLocationsController);
router.get('/locations/popular', getPopularLocalitiesController);

// Magazine routes
router.get('/', validateRequest({ query: articleQuerySchema }), getArticlesController);
router.get('/:slug', getArticleBySlugController);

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

export const contentRoutes = router;
