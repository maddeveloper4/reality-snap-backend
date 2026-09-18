import { Request, Response } from 'express';
import { VendorService } from './vendor.service';
import { VENDOR_CATEGORIES, normalizeVendorCategory } from './vendor.validator';
import { AuthService } from '../auth/auth.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';

export const vendorRegisterController = asyncHandler(async (req: Request, res: Response) => {
  const userAgent = req.headers['user-agent'];
  const ipAddress = req.ip;
  const { user, tokens } = await AuthService.register(
    { ...req.body, role: 'vendor' },
    userAgent,
    ipAddress
  );

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 201, 'Vendor registered successfully', {
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
});

export const vendorLoginController = asyncHandler(async (req: Request, res: Response) => {
  const userAgent = req.headers['user-agent'];
  const ipAddress = req.ip;
  const { user, tokens } = await AuthService.login(req.body, userAgent, ipAddress);

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 200, 'Vendor login successful', {
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
});

export const vendorLogoutController = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.body.refreshToken || req.cookies?.refreshToken;
  await AuthService.logout(refreshToken);

  res.clearCookie('refreshToken');
  return sendSuccess(res, 200, 'Vendor logout successful');
});

export const getVendorCategoriesController = asyncHandler(async (_req: Request, res: Response) => {
  return sendSuccess(res, 200, 'Vendor categories retrieved', VENDOR_CATEGORIES);
});

export const getMyProfileController = asyncHandler(async (req: Request, res: Response) => {
  const { vendors } = await VendorService.getMyListings(req.user!.id);
  return sendSuccess(res, 200, 'Vendor profile retrieved', vendors[0] || null);
});

export const createVendorController = asyncHandler(async (req: Request, res: Response) => {
  const vendor = await VendorService.createVendor(req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.vendorList);
  return sendSuccess(res, 201, 'Vendor profile created successfully', vendor);
});

export const getVendorsController = asyncHandler(async (req: Request, res: Response) => {
  const { vendors, meta } = await VendorService.getVendors(req.query as any);
  return sendSuccess(res, 200, 'Vendor directory retrieved', vendors, meta);
});

export const getVendorsByCategoryController = asyncHandler(async (req: Request, res: Response) => {
  const normalizedCategory = normalizeVendorCategory(req.params.category) || req.params.category;
  const { vendors, meta } = await VendorService.getVendors({
    ...req.query,
    category: normalizedCategory as any,
  } as any);
  return sendSuccess(res, 200, `Vendors for category ${req.params.category}`, vendors, meta);
});

export const getMyListingsController = asyncHandler(async (req: Request, res: Response) => {
  const { vendors, meta } = await VendorService.getMyListings(req.user!.id, req.query);
  return sendSuccess(res, 200, 'My vendor listings retrieved', vendors, meta);
});

export const getVendorByIdController = asyncHandler(async (req: Request, res: Response) => {
  const vendor = await VendorService.getVendorById(req.params.id, req.user?.id);
  return sendSuccess(res, 200, 'Vendor details retrieved', vendor);
});

export const updateVendorController = asyncHandler(async (req: Request, res: Response) => {
  const vendor = await VendorService.updateVendor(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorList);
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 200, 'Vendor profile updated successfully', vendor);
});

export const deleteVendorController = asyncHandler(async (req: Request, res: Response) => {
  const result = await VendorService.deleteVendor(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorList);
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 200, result.message);
});

export const verifyVendorController = asyncHandler(async (req: Request, res: Response) => {
  const { isVerified = true } = req.body;
  const vendor = await VendorService.verifyVendor(
    req.params.id,
    isVerified,
    req.user!.id
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorList);
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 200, `Vendor verification status set to ${isVerified}`, vendor);
});

export const getVendorSlotsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await VendorService.getAvailableSlots(req.params.id, req.query.date as string);
  return sendSuccess(res, 200, 'Vendor booking slots retrieved', result);
});

export const addVendorSlotsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await VendorService.addBookingSlots(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body.slots
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 201, result.message, result);
});

export const bookVendorSlotController = asyncHandler(async (req: Request, res: Response) => {
  const result = await VendorService.bookSlot(req.params.id, req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 200, result.message, result);
});

export const updateVendorSlotStatusController = asyncHandler(async (req: Request, res: Response) => {
  const { status } = req.body;
  const result = await VendorService.updateSlotStatus(
    req.params.id,
    req.params.slotId,
    req.user!.id,
    req.user!.role,
    status
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 200, result.message, result);
});

export const deleteVendorSlotController = asyncHandler(async (req: Request, res: Response) => {
  const result = await VendorService.deleteBookingSlot(
    req.params.id,
    req.params.slotId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 200, result.message, result);
});

export const getVendorCompletionController = asyncHandler(async (req: Request, res: Response) => {
  const vendor = await VendorService.getVendorById(req.params.id, req.user?.id);
  const completion = VendorService.calculateVendorProfileCompletion(vendor);
  return sendSuccess(res, 200, 'Vendor profile completion calculated', completion);
});

export const saveVendorDraftController = asyncHandler(async (req: Request, res: Response) => {
  const draft = await VendorService.saveDraft(
    req.user!.id,
    req.body,
    req.params.id || req.body.draftId
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorList);
  return sendSuccess(res, 201, 'Vendor draft saved successfully', draft);
});

export const publishVendorDraftController = asyncHandler(async (req: Request, res: Response) => {
  const vendor = await VendorService.publishDraft(
    req.params.id,
    req.user!.id,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.vendorList);
  await cacheInvalidateNamespace(CACHE_KEYS.vendorDetail);
  return sendSuccess(res, 200, 'Vendor listing published successfully', vendor);
});

