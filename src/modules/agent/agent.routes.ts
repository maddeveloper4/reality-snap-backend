import { Router } from 'express';
import {
  createAgentController,
  getAgentsController,
  getAgentByIdController,
  getAgentStatsController,
  updateAgentController,
  deleteAgentController,
  verifyAgentController,
  getTeamMembersController,
  addTeamMemberController,
  updateTeamMemberController,
  removeTeamMemberController,
} from './agent.controller';
import { authenticate, optionalAuth, authorizeRoles, validateRequest, cacheResponse, writeRateLimiter } from '../../middlewares';
import {
  createAgentSchema,
  updateAgentSchema,
  verifyAgentSchema,
  agentQuerySchema,
  addTeamMemberSchema,
  updateTeamMemberSchema,
} from './agent.validator';
import { getQuestionsController, createQuestionController, getQAStatsController } from '../qa';

const router = Router();

router.get('/', cacheResponse('agent:list', 300), validateRequest({ query: agentQuerySchema }), getAgentsController);
router.get('/:id', cacheResponse('agent:detail', 300), getAgentByIdController);
router.get('/:id/stats', cacheResponse('agent:stats', 300), getAgentStatsController);
router.get('/:id/team', cacheResponse('agent:detail', 300), getTeamMembersController);

// --- Agent Q&A Integration ---
router.get('/:id/questions', optionalAuth, cacheResponse('qa:list', 120), (req, res, next) => {
  req.query.targetType = 'agent';
  req.query.targetId = req.params.id;
  return getQuestionsController(req, res, next);
});

router.post('/:id/questions', authenticate, writeRateLimiter, (req, res, next) => {
  req.body.targetType = 'agent';
  req.body.targetId = req.params.id;
  return createQuestionController(req, res, next);
});

router.get('/:id/qa-stats', cacheResponse('qa:stats', 300), (req, res, next) => {
  req.params.targetType = 'agent';
  req.params.targetId = req.params.id;
  return getQAStatsController(req, res, next);
});


router.post(
  '/',
  authenticate,
  authorizeRoles('agent', 'admin'),
  validateRequest({ body: createAgentSchema }),
  createAgentController
);

router.post(
  '/:id/team',
  authenticate,
  authorizeRoles('agent', 'admin'),
  validateRequest({ body: addTeamMemberSchema }),
  addTeamMemberController
);

router.patch(
  '/:id/team/:memberId',
  authenticate,
  authorizeRoles('agent', 'admin'),
  validateRequest({ body: updateTeamMemberSchema }),
  updateTeamMemberController
);

router.delete(
  '/:id/team/:memberId',
  authenticate,
  authorizeRoles('agent', 'admin'),
  removeTeamMemberController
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
