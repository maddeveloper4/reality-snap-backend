import { Router } from 'express';
import {
  createBuilderController,
  getBuildersController,
  getBuilderByIdController,
  getProjectsByBuilderController,
  getMyBuilderProfileController,
  updateBuilderController,
  deleteBuilderController,
  verifyBuilderController,
  addBuilderAwardController,
  removeBuilderAwardController,
  verifyBuilderAwardController,
  addBuilderAccreditationController,
  removeBuilderAccreditationController,
  verifyBuilderAccreditationController,
  addBuilderPortfolioItemController,
  updateBuilderPortfolioItemController,
  deleteBuilderPortfolioItemController,
  getBuilderCompletionController,
} from './builder.controller';
import { authenticate, optionalAuth, authorizeRoles, validateRequest, cacheResponse, writeRateLimiter } from '../../middlewares';
import {
  createBuilderSchema,
  updateBuilderSchema,
  verifyBuilderSchema,
  builderQuerySchema,
  addBuilderAwardSchema,
  verifyBuilderAwardSchema,
  addBuilderAccreditationSchema,
  verifyBuilderAccreditationSchema,
  builderPortfolioItemSchema,
} from './builder.validator';

import { Types } from 'mongoose';
import { getQuestionsController, createQuestionController, getQAStatsController } from '../qa';
import { createLeadController } from '../lead/lead.controller';
import { Builder } from './builder.model';
import { asyncHandler, AppError } from '../../utils';

const router = Router();

router.get('/my-profile', authenticate, getMyBuilderProfileController);
router.get('/', cacheResponse('builder:list', 300), validateRequest({ query: builderQuerySchema }), getBuildersController);
router.get('/:id', cacheResponse('builder:detail', 300), getBuilderByIdController);
router.get('/:id/completion', optionalAuth, getBuilderCompletionController);
router.get('/:id/projects', cacheResponse('builder:projects', 300), getProjectsByBuilderController);

router.post(
  '/:id/inquire',
  optionalAuth,
  writeRateLimiter,
  asyncHandler(async (req, _res, next) => {
    if (!Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid builder ID format', 400);
    }
    const builder = await Builder.findById(req.params.id);
    if (!builder) {
      throw new AppError('Builder not found', 404);
    }
    req.body = {
      name: (req as any).user?.name || 'Builder Inquiry',
      email: (req as any).user?.email,
      phone: (req as any).user?.phone,
      message: `Inquiry for builder ${builder?.name || req.params.id}`,
      isMarketplaceEligible: false,
      ...req.body,
      builder: req.params.id,
      assignedTo: builder.owner ? builder.owner.toString() : undefined,
    };
    next();
  }),
  createLeadController
);

// --- Builder Q&A Integration ---
router.get('/:id/questions', optionalAuth, cacheResponse('qa:list', 120), (req, res, next) => {
  req.query.targetType = 'builder';
  req.query.targetId = req.params.id;
  return getQuestionsController(req, res, next);
});

router.post('/:id/questions', authenticate, writeRateLimiter, (req, res, next) => {
  req.body.targetType = 'builder';
  req.body.targetId = req.params.id;
  return createQuestionController(req, res, next);
});

router.get('/:id/qa-stats', cacheResponse('qa:stats', 300), (req, res, next) => {
  req.params.targetType = 'builder';
  req.params.targetId = req.params.id;
  return getQAStatsController(req, res, next);
});

router.post(
  '/',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: createBuilderSchema }),
  createBuilderController
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateBuilderSchema }),
  updateBuilderController
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: updateBuilderSchema }),
  updateBuilderController
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteBuilderController
);

router.patch(
  '/:id/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyBuilderSchema }),
  verifyBuilderController
);

// --- Builder Awards Management ---
router.post(
  '/:id/awards',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addBuilderAwardSchema }),
  addBuilderAwardController
);

router.delete(
  '/:id/awards/:awardId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  removeBuilderAwardController
);

router.patch(
  '/:id/awards/:awardId/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyBuilderAwardSchema }),
  verifyBuilderAwardController
);

// --- Builder Accreditations Management ---
router.post(
  '/:id/accreditations',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: addBuilderAccreditationSchema }),
  addBuilderAccreditationController
);

router.delete(
  '/:id/accreditations/:accreditationId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  removeBuilderAccreditationController
);

router.patch(
  '/:id/accreditations/:accreditationId/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyBuilderAccreditationSchema }),
  verifyBuilderAccreditationController
);

// --- Builder Portfolio Management ---
router.post(
  '/:id/portfolio',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: builderPortfolioItemSchema }),
  addBuilderPortfolioItemController
);

router.put(
  '/:id/portfolio/:portfolioId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  validateRequest({ body: builderPortfolioItemSchema.partial() }),
  updateBuilderPortfolioItemController
);

router.delete(
  '/:id/portfolio/:portfolioId',
  authenticate,
  authorizeRoles('builder', 'admin'),
  deleteBuilderPortfolioItemController
);

export const builderRoutes = router;


