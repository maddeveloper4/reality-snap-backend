import { Request, Response } from 'express';
import { AgentService } from './agent.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';

export const createAgentController = asyncHandler(async (req: Request, res: Response) => {
  const agent = await AgentService.createAgent(req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.agentList);
  return sendSuccess(res, 201, 'Agent profile created successfully', agent);
});

export const getAgentsController = asyncHandler(async (req: Request, res: Response) => {
  const { agents, meta } = await AgentService.getAgents(req.query as any);
  return sendSuccess(res, 200, 'Agent directory retrieved', agents, meta);
});

export const getAgentByIdController = asyncHandler(async (req: Request, res: Response) => {
  const agent = await AgentService.getAgentById(req.params.id);
  return sendSuccess(res, 200, 'Agent profile retrieved', agent);
});

export const getAgentMeController = asyncHandler(async (req: Request, res: Response) => {
  const agent = await AgentService.getAgentByUserId(req.user!.id);
  return sendSuccess(res, 200, 'Agent profile retrieved successfully', agent);
});

export const getAgentStatsController = asyncHandler(async (req: Request, res: Response) => {
  const stats = await AgentService.getAgentStats(req.params.id);
  return sendSuccess(res, 200, 'Agent statistics retrieved', stats);
});

export const getAgentPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const currentUserId = (req as any).user?.id;
  const { properties, meta } = await AgentService.getAgentProperties(
    req.params.id,
    req.query as any,
    currentUserId
  );
  return sendSuccess(res, 200, 'Agent active listings retrieved', properties, meta);
});

export const updateAgentController = asyncHandler(async (req: Request, res: Response) => {
  const agent = await AgentService.updateAgent(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentList);
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 200, 'Agent profile updated successfully', agent);
});

export const deleteAgentController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AgentService.deleteAgent(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentList);
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 200, result.message);
});

export const verifyAgentController = asyncHandler(async (req: Request, res: Response) => {
  const { isVerified = true, reason } = req.body;
  const agent = await AgentService.verifyAgent(
    req.params.id,
    isVerified,
    req.user!.id,
    reason
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentList);
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 200, `Agent verification status set to ${isVerified}`, agent);
});


// Team & Hierarchy Controllers

export const getTeamMembersController = asyncHandler(async (req: Request, res: Response) => {
  const team = await AgentService.getTeamMembers(req.params.id);
  return sendSuccess(res, 200, 'Agent team roster retrieved successfully', team);
});

export const addTeamMemberController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AgentService.addTeamMember(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 201, result.message, result);
});

export const updateTeamMemberController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AgentService.updateTeamMember(
    req.params.id,
    req.params.memberId,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 200, result.message, result);
});

export const removeTeamMemberController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AgentService.removeTeamMember(
    req.params.id,
    req.params.memberId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 200, result.message, result);
});

export const addAgentPortfolioItemController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AgentService.addPortfolioItem(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 201, result.message, result);
});

export const updateAgentPortfolioItemController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AgentService.updatePortfolioItem(
    req.params.id,
    req.params.portfolioId,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 200, result.message, result);
});

export const deleteAgentPortfolioItemController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AgentService.deletePortfolioItem(
    req.params.id,
    req.params.portfolioId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.agentDetail);
  return sendSuccess(res, 200, result.message);
});

export const getAgentCompletionController = asyncHandler(async (req: Request, res: Response) => {
  const agent = await AgentService.getAgentById(req.params.id);
  const completion = AgentService.calculateAgentProfileCompletion(agent);
  return sendSuccess(res, 200, 'Agent profile completion calculated', completion);
});
