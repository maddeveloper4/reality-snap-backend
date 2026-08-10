import { Router } from 'express';
import {
  createProjectController,
  getProjectsController,
  getProjectByIdController,
  updateProjectController,
} from './project.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createProjectSchema,
  updateProjectSchema,
  projectQuerySchema,
} from './project.validator';

const router = Router();

router.get('/', cacheResponse('project:list', 300), validateRequest({ query: projectQuerySchema }), getProjectsController);
router.get('/:id', cacheResponse('project:detail', 300), getProjectByIdController);

router.post(
  '/',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: createProjectSchema }),
  createProjectController
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateProjectSchema }),
  updateProjectController
);

export const projectRoutes = router;
