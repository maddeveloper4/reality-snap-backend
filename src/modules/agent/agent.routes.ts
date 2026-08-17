import { Router } from 'express';
import {
  createAgentController,
  getAgentsController,
  getAgentByIdController,
  updateAgentController,
} from './agent.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createAgentSchema,
  updateAgentSchema,
  agentQuerySchema,
} from './agent.validator';

const router = Router();

router.get('/', cacheResponse('agent:list', 300), validateRequest({ query: agentQuerySchema }), getAgentsController);
router.get('/:id', cacheResponse('agent:detail', 300), getAgentByIdController);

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

export const agentRoutes = router;
