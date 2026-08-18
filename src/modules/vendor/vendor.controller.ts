import { Request, Response } from 'express';
import { VendorService } from './vendor.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';

export const createVendorController = asyncHandler(async (req: Request, res: Response) => {
  const vendor = await VendorService.createVendor(req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.vendorList);
  return sendSuccess(res, 201, 'Vendor profile created successfully', vendor);
});

export const getVendorsController = asyncHandler(async (req: Request, res: Response) => {
  const { vendors, meta } = await VendorService.getVendors(req.query as any);
  return sendSuccess(res, 200, 'Vendor directory retrieved', vendors, meta);
});

export const getMyListingsController = asyncHandler(async (req: Request, res: Response) => {
  const { vendors, meta } = await VendorService.getMyListings(req.user!.id);
  return sendSuccess(res, 200, 'My vendor listings retrieved', vendors, meta);
});

export const getVendorByIdController = asyncHandler(async (req: Request, res: Response) => {
  const vendor = await VendorService.getVendorById(req.params.id);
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
