import { Request, Response } from 'express';
import { ProjectService } from './project.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';

export const createProjectController = asyncHandler(async (req: Request, res: Response) => {
  const project = await ProjectService.createProject(req.user!.id, req.user!.role, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.projectList);
  return sendSuccess(res, 201, 'Project created successfully', project);
});

export const getProjectsController = asyncHandler(async (req: Request, res: Response) => {
  const { projects, meta } = await ProjectService.getProjects(req.query as any);
  return sendSuccess(res, 200, 'Projects retrieved', projects, meta);
});

export const getProjectByIdController = asyncHandler(async (req: Request, res: Response) => {
  const project = await ProjectService.getProjectById(req.params.id);
  return sendSuccess(res, 200, 'Project details retrieved', project);
});

export const getProjectBySlugController = asyncHandler(async (req: Request, res: Response) => {
  const project = await ProjectService.getProjectBySlug(req.params.slug);
  return sendSuccess(res, 200, 'Project details retrieved', project);
});

export const updateProjectController = asyncHandler(async (req: Request, res: Response) => {
  const project = await ProjectService.updateProject(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectList);
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 200, 'Project updated successfully', project);
});

export const deleteProjectController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ProjectService.deleteProject(req.params.id, req.user!.id, req.user!.role);
  await cacheInvalidateNamespace(CACHE_KEYS.projectList);
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 200, result.message);
});

export const getProjectPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const { properties, meta } = await ProjectService.getProjectProperties(
    req.params.id || req.params.slug,
    page,
    limit
  );
  return sendSuccess(res, 200, 'Project properties retrieved', properties, meta);
});

export const getMyProjectsController = asyncHandler(async (req: Request, res: Response) => {
  const { projects, meta } = await ProjectService.getMyProjects(req.user!.id);
  return sendSuccess(res, 200, 'My projects retrieved', projects, meta);
});

export const getComparableProjectsController = asyncHandler(async (req: Request, res: Response) => {
  const comparables = await ProjectService.getComparableProjects(req.params.id);
  return sendSuccess(res, 200, 'Comparable projects retrieved', comparables);
});

export const getProjectStatsController = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await ProjectService.getProjectStats();
  return sendSuccess(res, 200, 'Project statistics retrieved', stats);
});


