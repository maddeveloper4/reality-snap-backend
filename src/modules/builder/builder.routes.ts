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
  addBuilderAccreditationController,
  removeBuilderAccreditationController,
  verifyBuilderAccreditationController,
} from './builder.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createBuilderSchema,
  updateBuilderSchema,
  verifyBuilderSchema,
  builderQuerySchema,
  addBuilderAwardSchema,
  verifyBuilderAwardSchema,
  addBuilderAccreditationSchema,
  verifyBuilderAccreditationSchema,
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

// --- Builder Accreditations Management ---
router.post(
  '/:id/accreditations',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addBuilderAccreditationSchema }),
  addBuilderAccreditationController
);

router.delete(
  '/:id/accreditations/:accreditationId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  removeBuilderAccreditationController
);

router.patch(
  '/:id/accreditations/:accreditationId/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyBuilderAccreditationSchema }),
  verifyBuilderAccreditationController
);

export const builderRoutes = router;


