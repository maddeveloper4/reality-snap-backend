import { Router } from 'express';
import {
  createProjectController,
  getProjectsController,
  getProjectByIdController,
  getProjectBySlugController,
  updateProjectController,
  deleteProjectController,
  getProjectPropertiesController,
} from './project.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createProjectSchema,
  updateProjectSchema,
  projectQuerySchema,
} from './project.validator';

const router = Router();

router.get(
  '/',
  cacheResponse('project:list', 300),
  validateRequest({ query: projectQuerySchema }),
  getProjectsController
);
router.get('/slug/:slug', cacheResponse('project:detail', 300), getProjectBySlugController);
router.get('/:id', cacheResponse('project:detail', 300), getProjectByIdController);
router.get('/:id/properties', getProjectPropertiesController);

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

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteProjectController
);

export const projectRoutes = router;

