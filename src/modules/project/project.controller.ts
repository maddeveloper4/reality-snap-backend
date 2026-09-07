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
  const { projects, meta } = await ProjectService.getMyProjects(req.user!.id, req.query);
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

// Polygon Spatial Search
export const searchProjectsByPolygonController = asyncHandler(async (req: Request, res: Response) => {
  const { projects, meta } = await ProjectService.searchProjectsByPolygon(req.body);
  return sendSuccess(res, 200, 'Projects within polygon retrieved successfully', projects, meta);
});

// Compare Projects
export const compareProjectsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ProjectService.compareProjects(req.body.projectIds);
  return sendSuccess(res, 200, 'Project comparison details retrieved', result);
});

// Brochure Download
export const downloadBrochureController = asyncHandler(async (req: Request, res: Response) => {
  const { buffer, filename } = await ProjectService.generateBrochure(req.params.id || req.params.slug);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  return res.send(buffer);
});

// Site Visit Booking
export const bookSiteVisitController = asyncHandler(async (req: Request, res: Response) => {
  const visit = await ProjectService.bookSiteVisit(
    req.params.id,
    req.user?.id,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 201, 'Site visit scheduled successfully', visit);
});

export const getSiteVisitsController = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const status = req.query.status as string | undefined;
  const { visits, meta } = await ProjectService.getSiteVisits(
    req.params.id,
    req.user!.id,
    req.user!.role,
    page,
    limit,
    status
  );
  return sendSuccess(res, 200, 'Site visits retrieved', visits, meta);
});

export const updateSiteVisitStatusController = asyncHandler(async (req: Request, res: Response) => {
  const visit = await ProjectService.updateSiteVisitStatus(
    req.params.id,
    req.params.visitId,
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 200, 'Site visit status updated', visit);
});

// Sub-resource Controllers: Milestones
export const addMilestoneController = asyncHandler(async (req: Request, res: Response) => {
  const milestone = await ProjectService.addMilestone(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 201, 'Construction milestone added', milestone);
});

export const updateMilestoneController = asyncHandler(async (req: Request, res: Response) => {
  const milestone = await ProjectService.updateMilestone(
    req.params.id,
    req.params.milestoneId,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 200, 'Construction milestone updated', milestone);
});

export const deleteMilestoneController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ProjectService.deleteMilestone(
    req.params.id,
    req.params.milestoneId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 200, result.message);
});

// Sub-resource Controllers: Floor Plans
export const addFloorPlanController = asyncHandler(async (req: Request, res: Response) => {
  const floorPlan = await ProjectService.addFloorPlan(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 201, 'Floor plan added', floorPlan);
});

export const deleteFloorPlanController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ProjectService.deleteFloorPlan(
    req.params.id,
    req.params.floorPlanId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 200, result.message);
});

// Sub-resource Controllers: Bank Partners
export const addBankPartnerController = asyncHandler(async (req: Request, res: Response) => {
  const partner = await ProjectService.addBankPartner(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 201, 'Bank partner added', partner);
});

export const deleteBankPartnerController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ProjectService.deleteBankPartner(
    req.params.id,
    req.params.partnerId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 200, result.message);
});

// Sub-resource Controllers: Documents
export const addDocumentController = asyncHandler(async (req: Request, res: Response) => {
  const doc = await ProjectService.addDocument(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 201, 'Document attached successfully', doc);
});

export const deleteDocumentController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ProjectService.deleteDocument(
    req.params.id,
    req.params.docId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.projectDetail);
  return sendSuccess(res, 200, result.message);
});

// Project Analytics
export const getProjectAnalyticsController = asyncHandler(async (req: Request, res: Response) => {
  const analytics = await ProjectService.getProjectAnalytics(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  return sendSuccess(res, 200, 'Project analytics retrieved', analytics);
});
