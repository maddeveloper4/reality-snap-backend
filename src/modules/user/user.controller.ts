import { Request, Response } from 'express';
import { UserService } from './user.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';
import { KYCSubmission } from './kyc.model';
import { UploadService } from '../upload/upload.service';

export const getProfileController = asyncHandler(async (req: Request, res: Response) => {
  const user = await UserService.getUserById(req.user!.id);
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete (userObj as any).password;
  (userObj as any).customId = user.customId || userObj.customId || null;
  if (userObj.role && typeof userObj.role === 'object' && 'slug' in userObj.role) {
    (userObj as any).roleId = userObj.role._id?.toString();
    (userObj as any).permissions = userObj.role.permissions || [];
    (userObj as any).role = userObj.role.slug;
  }
  let latestKyc: any = null;
  try {
    latestKyc = await KYCSubmission.findOne({ user: req.user!.id }).sort({ createdAt: -1 }).lean();
  } catch {
    latestKyc = null;
  }
  (userObj as any).kycStatus = latestKyc ? latestKyc.status : 'unsubmitted';
  (userObj as any).kyc = latestKyc || null;
  return sendSuccess(res, 200, 'Profile retrieved successfully', userObj);
});

export const updateProfileController = asyncHandler(async (req: Request, res: Response) => {
  const user = await UserService.updateProfile(req.user!.id, req.body);
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete (userObj as any).password;
  (userObj as any).customId = user.customId || userObj.customId || null;
  if (userObj.role && typeof userObj.role === 'object' && 'slug' in userObj.role) {
    (userObj as any).roleId = userObj.role._id?.toString();
    (userObj as any).permissions = userObj.role.permissions || [];
    (userObj as any).role = userObj.role.slug;
  }
  let latestKyc: any = null;
  try {
    latestKyc = await KYCSubmission.findOne({ user: req.user!.id }).sort({ createdAt: -1 }).lean();
  } catch {
    latestKyc = null;
  }
  (userObj as any).kycStatus = latestKyc ? latestKyc.status : 'unsubmitted';
  (userObj as any).kyc = latestKyc || null;
  return sendSuccess(res, 200, 'Profile updated successfully', userObj);
});

export const deleteMyAccountController = asyncHandler(async (req: Request, res: Response) => {
  const result = await UserService.deleteMyAccount(req.user!.id);
  return sendSuccess(res, 200, result.message);
});

export const changePasswordController = asyncHandler(async (req: Request, res: Response) => {
  await UserService.changePassword(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Password updated successfully');
});

export const toggleSavePropertyController = asyncHandler(async (req: Request, res: Response) => {
  const { propertyId } = req.params;
  const result = await UserService.toggleSaveProperty(req.user!.id, propertyId);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  const msg = result.isSaved ? 'Property saved to favorites' : 'Property removed from favorites';
  return sendSuccess(res, 200, msg, result);
});

export const saveVendorController = asyncHandler(async (req: Request, res: Response) => {
  const { vendorId } = req.params;
  const result = await UserService.saveVendor(req.user!.id, vendorId);
  return sendSuccess(res, 200, result.message);
});

export const unsaveVendorController = asyncHandler(async (req: Request, res: Response) => {
  const { vendorId } = req.params;
  const result = await UserService.unsaveVendor(req.user!.id, vendorId);
  return sendSuccess(res, 200, result.message);
});

export const getSavedVendorsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await UserService.getSavedVendors(req.user!.id, req.query);
  return sendSuccess(res, 200, 'Saved vendors retrieved successfully', result.vendors, result.meta);
});

export const saveSearchController = asyncHandler(async (req: Request, res: Response) => {
  const { title, query } = req.body;
  const searches = await UserService.saveSearch(req.user!.id, title, query);
  return sendSuccess(res, 200, 'Search query saved', searches);
});

// --- Saved Addresses ---

export const getSavedAddressesController = asyncHandler(async (req: Request, res: Response) => {
  const addresses = await UserService.getSavedAddresses(req.user!.id);
  return sendSuccess(res, 200, 'Saved addresses retrieved', addresses);
});

export const addSavedAddressController = asyncHandler(async (req: Request, res: Response) => {
  const address = await UserService.addSavedAddress(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Address saved successfully', address);
});

export const deleteSavedAddressController = asyncHandler(async (req: Request, res: Response) => {
  const { addressId } = req.params;
  const result = await UserService.deleteSavedAddress(req.user!.id, addressId);
  return sendSuccess(res, 200, result.message);
});

// --- Preferences ---

export const updatePreferencesController = asyncHandler(async (req: Request, res: Response) => {
  const preferences = await UserService.updatePreferences(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Preferences updated successfully', preferences);
});

// --- Search History ---

export const getSearchHistoryController = asyncHandler(async (req: Request, res: Response) => {
  const history = await UserService.getSearchHistory(req.user!.id);
  return sendSuccess(res, 200, 'Search history retrieved', history);
});

export const clearSearchHistoryController = asyncHandler(async (req: Request, res: Response) => {
  const result = await UserService.clearSearchHistory(req.user!.id);
  return sendSuccess(res, 200, result.message);
});

// --- Staff / Admin User Administration ---

export const listUsersAdminController = asyncHandler(async (req: Request, res: Response) => {
  const result = await UserService.listUsersAdmin(req.query as any);
  const sanitizedUsers = result.users.map((u: any) => {
    const obj = u.toObject ? u.toObject() : { ...u };
    delete obj.password;
    obj.customId = u.customId || obj.customId || null;
    return obj;
  });
  return sendSuccess(res, 200, 'Users retrieved successfully', {
    ...result,
    users: sanitizedUsers,
  });
});

export const getUserByIdAdminController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = await UserService.getUserByIdAdmin(id);
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete (userObj as any).password;
  (userObj as any).customId = user.customId || userObj.customId || null;
  return sendSuccess(res, 200, 'User retrieved successfully', userObj);
});

export const updateUserAdminController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = await UserService.updateUserAdmin(id, req.body);
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete (userObj as any).password;
  (userObj as any).customId = user.customId || userObj.customId || null;
  return sendSuccess(res, 200, 'User updated successfully by admin', userObj);
});

export const banUserController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;
  const user = await UserService.banUser(id, reason);
  return sendSuccess(res, 200, 'User banned successfully', user);
});

export const unbanUserController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = await UserService.unbanUser(id);
  return sendSuccess(res, 200, 'User unbanned successfully', user);
});

export const deleteUserAdminController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await UserService.deleteUserAdmin(id);
  return sendSuccess(res, 200, result.message);
});

export const createUserAdminController = asyncHandler(async (req: Request, res: Response) => {
  const user = await UserService.createUserAdmin(req.body);
  const userObj = user.toObject ? user.toObject() : { ...user };
  delete (userObj as any).password;
  (userObj as any).customId = user.customId || userObj.customId || null;
  return sendSuccess(res, 201, 'User created successfully by admin', userObj);
});

export const backfillCustomIdsController = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await UserService.backfillAllMissingCustomIds();
  return sendSuccess(res, 200, 'Custom IDs backfilled successfully', stats);
});

export const submitKYCController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  let frontImageUrl = req.body.frontImageUrl;
  let backImageUrl = req.body.backImageUrl;

  if (req.files) {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    if (files.idDocument && files.idDocument[0]) {
      const saved = await UploadService.saveFiles([files.idDocument[0]], userId);
      frontImageUrl = saved[0]?.url;
    }
    if (files.addressProof && files.addressProof[0]) {
      const saved = await UploadService.saveFiles([files.addressProof[0]], userId);
      backImageUrl = saved[0]?.url;
    }
  }

  const docType = (req.body.docType || req.body.idType || 'aadhaar').toLowerCase();
  const docNumberMasked = req.body.docNumberMasked || req.body.idNumber || 'XXXX';

  const kyc = await KYCSubmission.create({
    user: userId,
    docType,
    docNumberMasked,
    frontImageUrl: frontImageUrl || '',
    backImageUrl: backImageUrl || '',
    status: 'pending',
  });
  return sendSuccess(res, 201, 'KYC document submitted for verification', kyc);
});


export const getKYCStatusController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const kyc = await KYCSubmission.findOne({ user: userId }).sort({ createdAt: -1 });
  return sendSuccess(res, 200, 'KYC status retrieved', kyc || { status: 'unsubmitted' });
});
