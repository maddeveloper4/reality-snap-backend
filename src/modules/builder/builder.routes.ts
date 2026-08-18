import { Router } from 'express';
import {
  createBuilderController,
  getBuildersController,
  getBuilderByIdController,
  getProjectsByBuilderController,
  getMyBuilderProfileController,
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

router.get('/my-profile', authenticate, getMyBuilderProfileController);
router.get('/', cacheResponse('builder:list', 300), validateRequest({ query: builderQuerySchema }), getBuildersController);
router.get('/:id', cacheResponse('builder:detail', 300), getBuilderByIdController);
router.get('/:id/projects', cacheResponse('builder:projects', 300), getProjectsByBuilderController);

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

router.put(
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

