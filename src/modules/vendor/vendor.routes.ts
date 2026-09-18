import { Router } from 'express';
import { Types } from 'mongoose';
import { Vendor } from './vendor.model';
import {
  createVendorController,
  getMyListingsController,
  getVendorsController,
  getVendorsByCategoryController,
  getVendorByIdController,
  getVendorCategoriesController,
  getMyProfileController,
  vendorRegisterController,
  vendorLoginController,
  vendorLogoutController,
  updateVendorController,
  deleteVendorController,
  verifyVendorController,
  getVendorSlotsController,
  addVendorSlotsController,
  bookVendorSlotController,
  updateVendorSlotStatusController,
  deleteVendorSlotController,
  getVendorCompletionController,
  saveVendorDraftController,
  publishVendorDraftController,
} from './vendor.controller';
import { createLeadController, getLeadsController } from '../lead/lead.controller';
import { submitKYCController } from '../user/user.controller';
import { submitKYCSchema } from '../user/user.validator';
import { authenticate, optionalAuth, authorizeRoles, validateRequest, cacheResponse, authRateLimiter, writeRateLimiter } from '../../middlewares';
import { getQuestionsController, createQuestionController, getQAStatsController } from '../qa';
import { asyncHandler, AppError } from '../../utils';
import {
  createVendorSchema,
  updateVendorSchema,
  saveVendorDraftSchema,
  publishVendorSchema,
  verifyVendorSchema,
  vendorQuerySchema,
  addBookingSlotsSchema,
  bookVendorSlotSchema,
  updateVendorSlotStatusSchema,
} from './vendor.validator';
import { registerSchema, loginSchema } from '../auth/auth.validator';

const router = Router();

// Public vendor registration alias
router.post(
  '/register',
  authRateLimiter,
  validateRequest({ body: registerSchema.omit({ role: true }).partial({ phone: true }) }),
  vendorRegisterController
);

// Public vendor login alias
router.post(
  '/login',
  authRateLimiter,
  validateRequest({ body: loginSchema }),
  vendorLoginController
);

// Vendor logout alias
router.post('/logout', authenticate, vendorLogoutController);

router.get('/categories', cacheResponse('vendor:categories', 600), getVendorCategoriesController);
router.get('/category/:category', cacheResponse('vendor:list', 300), getVendorsByCategoryController);
router.get('/my-profile', authenticate, getMyProfileController);
router.get('/my-listings', authenticate, getMyListingsController);
router.get('/inquiries', authenticate, getLeadsController);

// Vendor KYC upload alias
router.post(
  '/kyc',
  authenticate,
  validateRequest({ body: submitKYCSchema }),
  submitKYCController
);

router.get('/', cacheResponse('vendor:list', 300), validateRequest({ query: vendorQuerySchema }), getVendorsController);

// User-scoped draft endpoints
router.post(
  '/draft',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  writeRateLimiter,
  validateRequest({ body: saveVendorDraftSchema }),
  saveVendorDraftController
);

router.put(
  '/draft/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  writeRateLimiter,
  validateRequest({ body: saveVendorDraftSchema }),
  saveVendorDraftController
);

router.patch(
  '/draft/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  writeRateLimiter,
  validateRequest({ body: saveVendorDraftSchema }),
  saveVendorDraftController
);

// Listings aliases
router.get('/listings', authenticate, getMyListingsController);
router.get('/listings/:id', optionalAuth, cacheResponse('vendor:detail', 300), getVendorByIdController);

router.post(
  '/:id/publish',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  writeRateLimiter,
  validateRequest({ body: publishVendorSchema }),
  publishVendorDraftController
);

router.get('/:id', optionalAuth, cacheResponse('vendor:detail', 300), getVendorByIdController);
router.get('/:id/completion', optionalAuth, getVendorCompletionController);

router.post(
  '/:id/quote',
  optionalAuth,
  asyncHandler(async (req, _res, next) => {
    if (!Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid vendor ID format', 400);
    }
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      throw new AppError('Vendor not found', 404);
    }
    req.body = {
      name: req.body.name || (req as any).user?.name || 'Vendor Quote Request',
      email: req.body.email || (req as any).user?.email,
      phone: req.body.phone || (req as any).user?.phone,
      message: req.body.message || `Quote requested for vendor ${vendor.name || req.params.id}`,
      isMarketplaceEligible: req.body.isMarketplaceEligible ?? false,
      ...req.body,
      vendor: req.params.id,
      assignedTo: vendor.owner ? vendor.owner.toString() : undefined,
    };
    next();
  }),
  createLeadController
);

router.post(
  '/',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: createVendorSchema }),
  createVendorController
);

router.post(
  '/listings',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: createVendorSchema }),
  createVendorController
);

router.patch(
  '/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: updateVendorSchema }),
  updateVendorController
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: updateVendorSchema }),
  updateVendorController
);

router.patch(
  '/listings/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: updateVendorSchema }),
  updateVendorController
);

router.put(
  '/listings/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: updateVendorSchema }),
  updateVendorController
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  deleteVendorController
);

router.delete(
  '/listings/:id',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  deleteVendorController
);

router.patch(
  '/:id/verify',
  authenticate,
  authorizeRoles('admin'),
  validateRequest({ body: verifyVendorSchema }),
  verifyVendorController
);

// --- Vendor Consultation Booking Slots Management ---
router.get('/:id/slots', getVendorSlotsController);

router.post(
  '/:id/slots',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: addBookingSlotsSchema }),
  addVendorSlotsController
);

router.post(
  '/:id/book-slot',
  authenticate,
  validateRequest({ body: bookVendorSlotSchema }),
  bookVendorSlotController
);

router.patch(
  '/:id/slots/:slotId',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  validateRequest({ body: updateVendorSlotStatusSchema }),
  updateVendorSlotStatusController
);

router.delete(
  '/:id/slots/:slotId',
  authenticate,
  authorizeRoles('vendor', 'admin'),
  deleteVendorSlotController
);

// --- Vendor Q&A Integration ---
router.get('/:id/questions', optionalAuth, cacheResponse('qa:list', 120), (req, res, next) => {
  req.query.targetType = 'vendor';
  req.query.targetId = req.params.id;
  return getQuestionsController(req, res, next);
});

router.post('/:id/questions', authenticate, writeRateLimiter, (req, res, next) => {
  req.body.targetType = 'vendor';
  req.body.targetId = req.params.id;
  return createQuestionController(req, res, next);
});

router.get('/:id/qa-stats', cacheResponse('qa:stats', 300), (req, res, next) => {
  req.params.targetType = 'vendor';
  req.params.targetId = req.params.id;
  return getQAStatsController(req, res, next);
});

export const vendorRoutes = router;


