import { Router } from 'express';
import {
  createBuilderController,
  getBuildersController,
  getBuilderByIdController,
  updateBuilderController,
} from './builder.controller';
import { authenticate, authorizeRoles, validateRequest } from '../../middlewares';
import {
  createBuilderSchema,
  updateBuilderSchema,
  builderQuerySchema,
} from './builder.validator';

const router = Router();

router.get('/', validateRequest({ query: builderQuerySchema }), getBuildersController);
router.get('/:id', getBuilderByIdController);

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

export const builderRoutes = router;
