import { Router } from 'express';
import {
  createProjectController,
  getProjectsController,
  getProjectByIdController,
  updateProjectController,
} from './project.controller';
import { authenticate, authorizeRoles, validateRequest } from '../../middlewares';
import {
  createProjectSchema,
  updateProjectSchema,
  projectQuerySchema,
} from './project.validator';

const router = Router();

router.get('/', validateRequest({ query: projectQuerySchema }), getProjectsController);
router.get('/:id', getProjectByIdController);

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
