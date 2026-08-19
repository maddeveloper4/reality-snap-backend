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
  addBuilderAwardController,
  removeBuilderAwardController,
  verifyBuilderAwardController,
} from './builder.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createBuilderSchema,
  updateBuilderSchema,
  verifyBuilderSchema,
  builderQuerySchema,
  addBuilderAwardSchema,
  verifyBuilderAwardSchema,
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

// --- Builder Awards Management ---
router.post(
  '/:id/awards',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addBuilderAwardSchema }),
  addBuilderAwardController
);

router.delete(
  '/:id/awards/:awardId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  removeBuilderAwardController
);

router.patch(
  '/:id/awards/:awardId/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyBuilderAwardSchema }),
  verifyBuilderAwardController
);

export const builderRoutes = router;

