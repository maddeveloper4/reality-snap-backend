import { Router } from 'express';
import {
  createVendorController,
  getMyListingsController,
  getVendorsController,
  getVendorsByCategoryController,
  getVendorByIdController,
  getVendorCategoriesController,
  getMyProfileController,
  vendorRegisterController,
  updateVendorController,
  deleteVendorController,
  verifyVendorController,
} from './vendor.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse, authRateLimiter } from '../../middlewares';
import {
  createVendorSchema,
  updateVendorSchema,
  verifyVendorSchema,
  vendorQuerySchema,
} from './vendor.validator';
import { registerSchema } from '../auth/auth.validator';

const router = Router();

// Public vendor registration alias
router.post(
  '/register',
  authRateLimiter,
  validateRequest({ body: registerSchema.omit({ role: true }).partial({ phone: true }) }),
  vendorRegisterController
);

router.get('/categories', cacheResponse('vendor:categories', 600), getVendorCategoriesController);
router.get('/category/:category', cacheResponse('vendor:list', 300), getVendorsByCategoryController);
router.get('/my-profile', authenticate, getMyProfileController);
router.get('/my-listings', authenticate, getMyListingsController);

router.get('/', cacheResponse('vendor:list', 300), validateRequest({ query: vendorQuerySchema }), getVendorsController);

// Listings aliases
router.get('/listings', authenticate, getMyListingsController);
router.get('/listings/:id', cacheResponse('vendor:detail', 300), getVendorByIdController);

router.get('/:id', cacheResponse('vendor:detail', 300), getVendorByIdController);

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

export const vendorRoutes = router;

