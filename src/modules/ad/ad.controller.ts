import { Request, Response } from 'express';
import { AdService } from './ad.service';
import { AdPlacement, AdStatus } from './ad.model';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace } from '../../utils';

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

export const recordAdImpressionController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await AdService.recordImpression(id);
  return sendSuccess(res, 200, 'Ad impression recorded successfully', result);
});

export const recordBatchImpressionsController = asyncHandler(async (req: Request, res: Response) => {
  const { adIds } = req.body;
  const result = await AdService.recordBatchImpressions(adIds);
  return sendSuccess(res, 200, result.message);
});

export const createAdController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.createAd(req.body, req.user!.id);
  await cacheInvalidateNamespace('ad:active');
  return sendSuccess(res, 201, 'Advertisement campaign created successfully', ad);
});

export const getMyAdsController = asyncHandler(async (req: Request, res: Response) => {
  const { ads, meta } = await AdService.getUserAds(req.user!.id, req.query as any);
  return sendSuccess(res, 200, 'User advertisements retrieved', ads, meta);
});

export const getAdByIdController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.getAdById(req.params.id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'Advertisement details retrieved', ad);
});

export const updateAdStatusController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body as { status: AdStatus };
  const ad = await AdService.updateAdStatus(id, req.user!.id, req.user!.role, status);
  await cacheInvalidateNamespace('ad:active');
  return sendSuccess(res, 200, 'Advertisement status updated', ad);
});

export const updateAdController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const ad = await AdService.updateAd(id, req.user!.id, req.user!.role, req.body);
  await cacheInvalidateNamespace('ad:active');
  return sendSuccess(res, 200, 'Advertisement campaign updated successfully', ad);
});

export const deleteAdController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await AdService.deleteAd(id, req.user!.id, req.user!.role);
  await cacheInvalidateNamespace('ad:active');
  return sendSuccess(res, 200, result.message);
});

export const getAdAnalyticsController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const analytics = await AdService.getAdAnalytics(id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'Advertisement analytics retrieved', analytics);
});
