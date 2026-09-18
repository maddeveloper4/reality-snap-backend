import { Router } from 'express';
import {
  getProfileController,
  updateProfileController,
  deleteMyAccountController,
  changePasswordController,
  toggleSavePropertyController,
  saveSearchController,
  getSavedAddressesController,
  addSavedAddressController,
  deleteSavedAddressController,
  saveVendorController,
  unsaveVendorController,
  getSavedVendorsController,
  updatePreferencesController,
  getSearchHistoryController,
  clearSearchHistoryController,
  listUsersAdminController,
  getUserByIdAdminController,
  updateUserAdminController,
  banUserController,
  unbanUserController,
  deleteUserAdminController,
  createUserAdminController,
  backfillCustomIdsController,
  submitKYCController,
  getKYCStatusController,
} from './user.controller';
import { authenticate, authorize, validateRequest, uploadMemory } from '../../middlewares';
import {
  updateProfileSchema,
  changePasswordSchema,
  saveSearchSchema,
  saveAddressSchema,
  savedVendorParamsSchema,
  savedVendorsQuerySchema,
  updatePreferencesSchema,
  banUserSchema,
  adminUserQuerySchema,
  adminUpdateUserSchema,
  adminCreateUserSchema,
  submitKYCSchema,
} from './user.validator';

const router = Router();

// All user routes require authentication
router.use(authenticate);

// --- Self-Service Endpoints ---
router.get('/profile', getProfileController);

router.patch(
  '/profile',
  validateRequest({ body: updateProfileSchema }),
  updateProfileController
);
router.put(
  '/profile',
  validateRequest({ body: updateProfileSchema }),
  updateProfileController
);

router.delete('/me', deleteMyAccountController);

router.post(
  '/change-password',
  validateRequest({ body: changePasswordSchema }),
  changePasswordController
);

router.post('/save-property/:propertyId', toggleSavePropertyController);

router.post(
  '/save-search',
  validateRequest({ body: saveSearchSchema }),
  saveSearchController
);

// --- Saved Vendors ---
router.post(
  '/saved-vendors/:vendorId',
  validateRequest({ params: savedVendorParamsSchema }),
  saveVendorController
);
router.delete(
  '/saved-vendors/:vendorId',
  validateRequest({ params: savedVendorParamsSchema }),
  unsaveVendorController
);
router.get(
  '/saved-vendors',
  validateRequest({ query: savedVendorsQuerySchema }),
  getSavedVendorsController
);

router.get('/addresses', getSavedAddressesController);
router.post(
  '/addresses',
  validateRequest({ body: saveAddressSchema }),
  addSavedAddressController
);
router.delete('/addresses/:addressId', deleteSavedAddressController);

router.put(
  '/preferences',
  validateRequest({ body: updatePreferencesSchema }),
  updatePreferencesController
);

router.get('/search-history', getSearchHistoryController);
router.delete('/search-history', clearSearchHistoryController);

// KYC Endpoints
router.post(
  '/kyc',
  uploadMemory.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'addressProof', maxCount: 1 },
  ]),
  validateRequest({ body: submitKYCSchema }),
  submitKYCController
);
router.get('/kyc/status', getKYCStatusController);


// --- Staff / Admin User Administration ---
router.get(
  '/',
  authorize('admin'),
  validateRequest({ query: adminUserQuerySchema }),
  listUsersAdminController
);

router.post(
  '/',
  authorize('admin'),
  validateRequest({ body: adminCreateUserSchema }),
  createUserAdminController
);

router.get('/:id', authorize('admin'), getUserByIdAdminController);

router.patch(
  '/:id',
  authorize('admin'),
  validateRequest({ body: adminUpdateUserSchema }),
  updateUserAdminController
);

router.post(
  '/:id/ban',
  authorize('admin'),
  validateRequest({ body: banUserSchema }),
  banUserController
);

router.post('/:id/unban', authorize('admin'), unbanUserController);

router.delete('/:id', authorize('admin'), deleteUserAdminController);
router.post('/backfill-ids', authorize('admin'), backfillCustomIdsController);

export const userRoutes = router;
