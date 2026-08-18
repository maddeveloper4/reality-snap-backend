import { Router } from 'express';
import {
  createBuilderController,
  getBuildersController,
  getBuilderByIdController,
  updateBuilderController,
  deleteBuilderController,
  verifyBuilderController,
} from './builder.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createBuilderSchema,
  updateBuilderSchema,
  verifyBuilderSchema,
  builderQuerySchema,
} from './builder.validator';

const router = Router();

router.get('/', cacheResponse('builder:list', 300), validateRequest({ query: builderQuerySchema }), getBuildersController);
router.get('/:id', cacheResponse('builder:detail', 300), getBuilderByIdController);

router.post(
  '/',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: createBuilderSchema }),
  createBuilderController
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateBuilderSchema }),
  updateBuilderController
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteBuilderController
);

router.patch(
  '/:id/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyBuilderSchema }),
  verifyBuilderController
);

export const builderRoutes = router;
