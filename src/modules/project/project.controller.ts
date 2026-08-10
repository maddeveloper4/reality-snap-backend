import { Request, Response } from 'express';
import { ProjectService } from './project.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const createProjectController = asyncHandler(async (req: Request, res: Response) => {
  const project = await ProjectService.createProject(req.body);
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

export const updateProjectController = asyncHandler(async (req: Request, res: Response) => {
  const project = await ProjectService.updateProject(req.params.id, req.body);
  return sendSuccess(res, 200, 'Project updated successfully', project);
});
