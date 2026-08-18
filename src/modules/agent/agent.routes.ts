import { Router } from 'express';
import {
  createAgentController,
  getAgentsController,
  getAgentByIdController,
  getAgentStatsController,
  updateAgentController,
  deleteAgentController,
  verifyAgentController,
} from './agent.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createAgentSchema,
  updateAgentSchema,
  verifyAgentSchema,
  agentQuerySchema,
} from './agent.validator';

const router = Router();

router.get('/', cacheResponse('agent:list', 300), validateRequest({ query: agentQuerySchema }), getAgentsController);
router.get('/:id', cacheResponse('agent:detail', 300), getAgentByIdController);
router.get('/:id/stats', cacheResponse('agent:stats', 300), getAgentStatsController);

router.post(
  '/',
  authenticate,
  authorizeRoles('agent', 'admin'),
  validateRequest({ body: createAgentSchema }),
  createAgentController
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('agent', 'admin'),
  validateRequest({ body: updateAgentSchema }),
  updateAgentController
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('agent', 'admin'),
  deleteAgentController
);

router.patch(
  '/:id/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyAgentSchema }),
  verifyAgentController
);

export const agentRoutes = router;
