import { Router } from 'express';
import {
  createVendorController,
  getMyListingsController,
  getVendorsController,
  getVendorByIdController,
  updateVendorController,
} from './vendor.controller';
import { authenticate, authorizeRoles, validateRequest, cacheResponse } from '../../middlewares';
import {
  createVendorSchema,
  updateVendorSchema,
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

export const vendorRoutes = router;
