import { Request, Response } from 'express';
import { AdService } from './ad.service';
import { AdPlacement, AdStatus } from './ad.model';
import { sendSuccess, asyncHandler } from '../../utils';

export const getActiveAdsController = asyncHandler(async (req: Request, res: Response) => {
  const placement = req.query.placement as AdPlacement;
  const ads = await AdService.getActiveAds(placement);
  return sendSuccess(res, 200, 'Active advertisements retrieved', ads);
});

export const recordAdClickController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const ad = await AdService.recordClick(id);
  return sendSuccess(res, 200, 'Ad click recorded successfully', { targetUrl: ad.targetUrl });
});

export const createAdController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.createAd(req.body, req.user!.id);
  return sendSuccess(res, 201, 'Advertisement campaign created successfully', ad);
});

export const getMyAdsController = asyncHandler(async (req: Request, res: Response) => {
  const ads = await AdService.getUserAds(req.user!.id);
  return sendSuccess(res, 200, 'User advertisements retrieved', ads);
});

export const updateAdStatusController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body as { status: AdStatus };
  const ad = await AdService.updateAdStatus(id, status);
  return sendSuccess(res, 200, 'Advertisement status updated', ad);
});
