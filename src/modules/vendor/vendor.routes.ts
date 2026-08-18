import { Router } from 'express';
import {
  createVendorController,
  getMyListingsController,
  getVendorsController,
  getVendorByIdController,
  updateVendorController,
  deleteVendorController,
  verifyVendorController,
} from './vendor.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createVendorSchema,
  updateVendorSchema,
  verifyVendorSchema,
  vendorQuerySchema,
} from './vendor.validator';

const router = Router();

router.get('/', cacheResponse('vendor:list', 300), validateRequest({ query: vendorQuerySchema }), getVendorsController);
router.get('/my-listings', authenticate, getMyListingsController);
router.get('/:id', cacheResponse('vendor:detail', 300), getVendorByIdController);

router.post(
  '/',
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

router.delete(
  '/:id',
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
