import { Router } from 'express';
import {
  createProjectController,
  getProjectsController,
  getProjectByIdController,
  getProjectBySlugController,
  getMyProjectsController,
  getProjectStatsController,
  getComparableProjectsController,
  updateProjectController,
  deleteProjectController,
  getProjectPropertiesController,
} from './project.controller';
import { createLeadController } from '../lead/lead.controller';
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
router.get('/stats', cacheResponse('project:stats', 300), getProjectStatsController);
router.get('/my-projects', authenticate, getMyProjectsController);
router.get('/slug/:slug', cacheResponse('project:detail', 300), getProjectBySlugController);
router.get('/:id', cacheResponse('project:detail', 300), getProjectByIdController);
router.get('/:id/properties', getProjectPropertiesController);
router.get('/:id/comparable', cacheResponse('project:detail', 300), getComparableProjectsController);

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

router.put(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateProjectSchema }),
  updateProjectController
);

router.post(
  '/:id/site-visit',
  (req, _res, next) => {
    req.body = {
      project: req.params.id,
      name: req.body.name || 'Site Visit Inquiry',
      email: req.body.email || 'visitor@example.com',
      phone: req.body.phone || '9999999999',
      message: req.body.message || `Site visit requested for ${req.body.date || 'upcoming weekend'}`,
      ...req.body,
    };
    next();
  },
  createLeadController
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteProjectController
);

export const projectRoutes = router;


