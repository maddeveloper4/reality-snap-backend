import { Request, Response } from 'express';
import { AdService } from './ad.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const getActiveAdsController = asyncHandler(async (req: Request, res: Response) => {
  const ads = await AdService.getActiveAds(req.query as any);
  return sendSuccess(res, 200, 'Active advertisements retrieved', ads);
});

export const recordAdClickController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.recordClick(req.params.id);
  return sendSuccess(res, 200, 'Ad click recorded successfully', {
    targetUrl: ad.targetUrl,
  });
});

export const recordAdImpressionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AdService.recordImpression(req.params.id);
  return sendSuccess(res, 200, 'Ad impression recorded successfully', result);
});

export const recordBatchImpressionsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AdService.recordBatchImpressions(req.body.adIds);
  return sendSuccess(res, 200, result.message);
});

export const recordCreativeClickController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AdService.recordCreativeClick(req.params.id, req.params.creativeId);
  return sendSuccess(res, 200, 'Creative variant click recorded successfully', result);
});

export const recordCreativeImpressionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AdService.recordCreativeImpression(req.params.id, req.params.creativeId);
  return sendSuccess(res, 200, 'Creative variant impression recorded successfully', result);
});

export const getSponsoredListingsController = asyncHandler(async (req: Request, res: Response) => {
  const listings = await AdService.getSponsoredListings(req.query as any);
  return sendSuccess(res, 200, 'Sponsored listings retrieved', listings);
});

export const createAdController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.createAd(req.body, req.user!.id);
  return sendSuccess(res, 201, 'Advertisement campaign created successfully', ad);
});

export const getMyAdsController = asyncHandler(async (req: Request, res: Response) => {
  const { ads, meta } = await AdService.getUserAds(req.user!.id, req.query as any);
  return sendSuccess(res, 200, 'My advertisements retrieved', ads, meta);
});

export const getAdByIdController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.getAdById(req.params.id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'Advertisement details retrieved', ad);
});

export const updateAdStatusController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.updateAdStatus(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body.status
  );
  return sendSuccess(res, 200, 'Advertisement status updated', ad);
});

export const updateAdController = asyncHandler(async (req: Request, res: Response) => {
  const ad = await AdService.updateAd(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 200, 'Advertisement updated successfully', ad);
});

export const deleteAdController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AdService.deleteAd(req.params.id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, result.message);
});

export const getAdAnalyticsController = asyncHandler(async (req: Request, res: Response) => {
  const analytics = await AdService.getAdAnalytics(req.params.id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'Advertisement analytics retrieved', analytics);
});

export const addCreativeController = asyncHandler(async (req: Request, res: Response) => {
  const creative = await AdService.addCreative(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 201, 'Creative variant added successfully', creative);
});

export const updateCreativeController = asyncHandler(async (req: Request, res: Response) => {
  const creative = await AdService.updateCreative(
    req.params.id,
    req.params.creativeId,
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 200, 'Creative variant updated successfully', creative);
});

export const deleteCreativeController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AdService.deleteCreative(
    req.params.id,
    req.params.creativeId,
    req.user!.id,
    req.user!.role
  );
  return sendSuccess(res, 200, result.message);
});

export const getABTestResultsController = asyncHandler(async (req: Request, res: Response) => {
  const results = await AdService.getABTestResults(req.params.id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'A/B test performance results retrieved', results);
});

export const getAdminAdOverviewController = asyncHandler(async (_req: Request, res: Response) => {
  const overview = await AdService.getAdminAdOverview();
  return sendSuccess(res, 200, 'Admin advertisement monetization overview retrieved', overview);
});
