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
  searchProjectsByPolygonController,
  compareProjectsController,
  downloadBrochureController,
  bookSiteVisitController,
  getSiteVisitsController,
  updateSiteVisitStatusController,
  addMilestoneController,
  updateMilestoneController,
  deleteMilestoneController,
  addFloorPlanController,
  deleteFloorPlanController,
  addBankPartnerController,
  deleteBankPartnerController,
  addDocumentController,
  deleteDocumentController,
  getProjectAnalyticsController,
} from './project.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createProjectSchema,
  updateProjectSchema,
  projectQuerySchema,
  addMilestoneSchema,
  updateMilestoneSchema,
  addFloorPlanSchema,
  addBankPartnerSchema,
  addDocumentSchema,
  bookSiteVisitSchema,
  updateSiteVisitStatusSchema,
  compareProjectsSchema,
  projectPolygonSearchSchema,
} from './project.validator';

const router = Router();

// Public Discovery & Query Endpoints
router.get(
  '/',
  cacheResponse('project:list', 300),
  validateRequest({ query: projectQuerySchema }),
  getProjectsController
);
router.get('/stats', cacheResponse('project:stats', 300), getProjectStatsController);
router.get('/my-projects', authenticate, getMyProjectsController);

// Compare Projects
router.post(
  '/compare',
  validateRequest({ body: compareProjectsSchema }),
  compareProjectsController
);

// Polygon Search
router.post(
  '/search-polygon',
  validateRequest({ body: projectPolygonSearchSchema }),
  searchProjectsByPolygonController
);

// Slug Lookups & Brochure Downloads
router.get('/slug/:slug', cacheResponse('project:detail', 300), getProjectBySlugController);
router.get('/slug/:slug/brochure', downloadBrochureController);

// ID Lookups & Associated Properties
router.get('/:id', cacheResponse('project:detail', 300), getProjectByIdController);
router.get('/:id/brochure', downloadBrochureController);
router.get('/:id/properties', getProjectPropertiesController);
router.get('/:id/comparable', cacheResponse('project:detail', 300), getComparableProjectsController);

// Project Analytics (Builder/Admin only)
router.get(
  '/:id/analytics',
  authenticate,
  authorizeRoles('builder', 'admin'),
  getProjectAnalyticsController
);

// Create Project
router.post(
  '/',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: createProjectSchema }),
  createProjectController
);

// Update Project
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

// Delete Project
router.delete(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteProjectController
);

// Site Visit Booking & Scheduling
router.post(
  '/:id/visit',
  validateRequest({ body: bookSiteVisitSchema }),
  bookSiteVisitController
);

router.post(
  '/:id/site-visit',
  validateRequest({ body: bookSiteVisitSchema }),
  bookSiteVisitController
);

router.get(
  '/:id/visits',
  authenticate,
  authorizeRoles('builder', 'admin'),
  getSiteVisitsController
);

router.get(
  '/:id/site-visits',
  authenticate,
  authorizeRoles('builder', 'admin'),
  getSiteVisitsController
);

router.patch(
  '/:id/visits/:visitId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateSiteVisitStatusSchema }),
  updateSiteVisitStatusController
);

router.patch(
  '/:id/site-visits/:visitId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateSiteVisitStatusSchema }),
  updateSiteVisitStatusController
);

// Sub-resource: Construction Milestones
router.post(
  '/:id/milestones',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addMilestoneSchema }),
  addMilestoneController
);

router.patch(
  '/:id/milestones/:milestoneId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateMilestoneSchema }),
  updateMilestoneController
);

router.delete(
  '/:id/milestones/:milestoneId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteMilestoneController
);

// Sub-resource: Floor Plans
router.post(
  '/:id/floor-plans',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addFloorPlanSchema }),
  addFloorPlanController
);

router.delete(
  '/:id/floor-plans/:floorPlanId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteFloorPlanController
);

// Sub-resource: Bank Partners
router.post(
  '/:id/bank-partners',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addBankPartnerSchema }),
  addBankPartnerController
);

router.delete(
  '/:id/bank-partners/:partnerId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteBankPartnerController
);

// Sub-resource: Project Documents
router.post(
  '/:id/documents',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addDocumentSchema }),
  addDocumentController
);

router.delete(
  '/:id/documents/:docId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteDocumentController
);

export const projectRoutes = router;
