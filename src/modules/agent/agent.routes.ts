import { Router } from 'express';
import {
  createAgentController,
  getAgentsController,
  getAgentByIdController,
  getAgentStatsController,
  getAgentPropertiesController,
  updateAgentController,
  deleteAgentController,
  verifyAgentController,
  getTeamMembersController,
  addTeamMemberController,
  updateTeamMemberController,
  removeTeamMemberController,
  addAgentPortfolioItemController,
  updateAgentPortfolioItemController,
  deleteAgentPortfolioItemController,
  getAgentCompletionController,
  getAgentMeController,
} from './agent.controller';
import { authenticate, optionalAuth, authorizeRoles, validateRequest, cacheResponse, writeRateLimiter } from '../../middlewares';
import {
  createAgentSchema,
  updateAgentSchema,
  verifyAgentSchema,
  agentQuerySchema,
  agentPropertiesQuerySchema,
  addTeamMemberSchema,
  updateTeamMemberSchema,
  agentPortfolioItemSchema,
} from './agent.validator';
import { Types } from 'mongoose';
import { getQuestionsController, createQuestionController, getQAStatsController } from '../qa';
import { createLeadController } from '../lead/lead.controller';
import { Agent } from './agent.model';
import { asyncHandler, AppError } from '../../utils';

const router = Router();

router.get('/me', authenticate, getAgentMeController);
router.get('/', cacheResponse('agent:list', 300), validateRequest({ query: agentQuerySchema }), getAgentsController);
router.get('/:id', cacheResponse('agent:detail', 300), getAgentByIdController);
router.get('/:id/completion', optionalAuth, getAgentCompletionController);
router.get('/:id/stats', cacheResponse('agent:stats', 300), getAgentStatsController);
router.get(
  '/:id/properties',
  optionalAuth,
  cacheResponse('agent:properties', 120),
  validateRequest({ query: agentPropertiesQuerySchema }),
  getAgentPropertiesController
);

router.post(
  '/:id/inquire',
  optionalAuth,
  writeRateLimiter,
  asyncHandler(async (req, _res, next) => {
    if (!Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid agent ID format', 400);
    }
    const agent = await Agent.findById(req.params.id);
    if (!agent) {
      throw new AppError('Agent not found', 404);
    }
    req.body = {
      name: (req as any).user?.name || 'Agent Inquiry',
      email: (req as any).user?.email,
      phone: (req as any).user?.phone,
      message: `Inquiry for agent ${agent?.agencyName || req.params.id}`,
      isMarketplaceEligible: false,
      ...req.body,
      agent: req.params.id,
      assignedTo: agent.user ? agent.user.toString() : undefined,
    };
    next();
  }),
  createLeadController
);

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

// --- Agent Portfolio Routes ---
router.post(
  '/:id/portfolio',
  authenticate,
  authorizeRoles('agent', 'admin'),
  validateRequest({ body: agentPortfolioItemSchema }),
  addAgentPortfolioItemController
);

router.put(
  '/:id/portfolio/:portfolioId',
  authenticate,
  authorizeRoles('agent', 'admin'),
  validateRequest({ body: agentPortfolioItemSchema.partial() }),
  updateAgentPortfolioItemController
);

router.delete(
  '/:id/portfolio/:portfolioId',
  authenticate,
  authorizeRoles('agent', 'admin'),
  deleteAgentPortfolioItemController
);

export const agentRoutes = router;
