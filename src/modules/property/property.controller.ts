import { Request, Response } from 'express';
import { PropertyService } from './property.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';

export const createPropertyController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.createProperty(req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  return sendSuccess(res, 201, 'Property listing created successfully', property);
});

export const getPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const { properties, meta } = await PropertyService.getProperties(req.query as any, req.user?.id);
  return sendSuccess(res, 200, 'Property listings retrieved', properties, meta);
});

export const getFeaturedPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 10;
  const properties = await PropertyService.getFeaturedProperties(limit, req.user?.id);
  return sendSuccess(res, 200, 'Featured properties retrieved', properties);
});

export const getExploreBundleController = asyncHandler(async (req: Request, res: Response) => {
  const city = req.query.city as string | undefined;
  const bundle = await PropertyService.getExploreBundle(city);
  return sendSuccess(res, 200, 'Explore bundle retrieved successfully', bundle);
});

export const getNearbyPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const properties = await PropertyService.getNearbyProperties(req.query as any, req.user?.id);
  return sendSuccess(res, 200, 'Nearby properties retrieved', properties);
});

export const getMapPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const properties = await PropertyService.getMapProperties(req.query as any);
  return sendSuccess(res, 200, 'Map boundary properties retrieved', properties);
});

export const searchPropertiesByPolygonController = asyncHandler(async (req: Request, res: Response) => {
  const input = req.method === 'POST' ? req.body : { ...req.query, polygon: req.query.polygon };
  const result = await PropertyService.searchPropertiesByPolygon(input, req.user?.id);
  return sendSuccess(res, 200, 'Properties within custom polygon boundary retrieved successfully', result);
});

export const comparePropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const ids = req.query.ids as string;
  const properties = await PropertyService.compareProperties(ids, req.user?.id);
  return sendSuccess(res, 200, 'Comparison properties retrieved', properties);
});

export const getLocalityStatsController = asyncHandler(async (req: Request, res: Response) => {
  const { city, locality } = req.query as any;
  const stats = await PropertyService.getLocalityStats(city, locality);
  return sendSuccess(res, 200, 'Locality analytics stats retrieved', stats);
});

export const getTopBanksController = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const status = req.query.status as string | undefined;
  const topBanks = await PropertyService.getTopBanks(limit, status);
  return sendSuccess(res, 200, 'Top banks retrieved successfully', topBanks);
});

export const getMyListingsController = asyncHandler(async (req: Request, res: Response) => {
  const { properties, meta } = await PropertyService.getMyListings(req.user!.id, req.query);
  return sendSuccess(res, 200, 'My listings retrieved', properties, meta);
});

export const getSavedPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const { properties, stats, meta } = await PropertyService.getSavedProperties(
    req.user!.id,
    req.query as any
  );
  return sendSuccess(res, 200, 'Saved properties retrieved', properties, meta, { stats });
});

export const getListingAnalyticsController = asyncHandler(async (req: Request, res: Response) => {
  const analytics = await PropertyService.getListingAnalytics(req.params.id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'Listing analytics retrieved', analytics);
});

export const updateListingStatusController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.updateListingStatus(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, 'Listing status updated successfully', property);
});

export const renewPropertyController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.renewProperty(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, 'Property listing renewed for 45 days successfully', property);
});

export const upgradeListingController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.upgradeListing(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, 'Listing tier upgraded successfully', property);
});

export const reportPropertyController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PropertyService.reportProperty(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, result.message);
});

export const getPropertyByIdController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.getPropertyById(req.params.id, req.user?.id);
  return sendSuccess(res, 200, 'Property listing retrieved', property);
});

export const updatePropertyController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.updateProperty(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, 'Property listing updated successfully', property);
});

export const deletePropertyController = asyncHandler(async (req: Request, res: Response) => {
  await PropertyService.deleteProperty(req.params.id, req.user!.id, req.user!.role);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, 'Property listing deleted successfully');
});

export const getSimilarPropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 6;
  const properties = await PropertyService.getSimilarProperties(
    req.params.id,
    limit,
    req.user?.id
  );
  return sendSuccess(res, 200, 'Similar properties retrieved', properties);
});

export const downloadPropertyBrochureController = asyncHandler(async (req: Request, res: Response) => {
  const { buffer, filename } = await PropertyService.generateBrochure(req.params.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  return res.send(buffer);
});

export const relistPropertyController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.relistProperty(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 201, 'Property relisted successfully as a new listing with fresh 45-day validity', property);
});

export const getPropertyCompletionController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.getPropertyById(req.params.id, req.user?.id);
  const completion = PropertyService.calculatePropertyCompletion(property);
  return sendSuccess(res, 200, 'Property completion calculated', completion);
});

export const savePropertyDraftController = asyncHandler(async (req: Request, res: Response) => {
  const draft = await PropertyService.saveDraft(
    req.user!.id,
    req.body,
    req.params.id || req.body.draftId
  );
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  return sendSuccess(res, 201, 'Property draft saved successfully', draft);
});

export const publishPropertyDraftController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PropertyService.publishDraft(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
  await cacheInvalidateNamespace(CACHE_KEYS.propertyDetail);
  return sendSuccess(res, 200, 'Property listing published successfully', property);
});

