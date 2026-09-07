import { Request, Response } from 'express';
import { SearchService } from './search.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const globalSearchController = asyncHandler(async (req: Request, res: Response) => {
  const { q, type } = req.query as { q: string; type?: string };
  const { results, meta } = await SearchService.globalSearch(q, type, req.query);
  return sendSuccess(res, 200, 'Search results retrieved', results, meta);
});

export const autocompleteController = asyncHandler(async (req: Request, res: Response) => {
  const { q } = req.query as { q: string };
  const suggestions = await SearchService.autocomplete(q);
  return sendSuccess(res, 200, 'Autocomplete suggestions retrieved', suggestions);
});

export const getNearbyPlacesController = asyncHandler(async (req: Request, res: Response) => {
  const { lat, lng, radius } = req.query as { lat: string; lng: string; radius?: string };
  const places = await SearchService.getNearbyPlaces(parseFloat(lat), parseFloat(lng), radius ? parseInt(radius) : 5000);
  return sendSuccess(res, 200, 'Nearby places retrieved', places);
});

export const getFrequentSearchesController = asyncHandler(async (_req: Request, res: Response) => {
  const data = await SearchService.getFrequentSearches();
  return sendSuccess(res, 200, 'Frequent searches retrieved', data);
});

export const comparePropertiesController = asyncHandler(async (req: Request, res: Response) => {
  const { propertyIds } = req.body;
  const comparison = await SearchService.compareProperties(propertyIds);
  return sendSuccess(res, 200, 'Property comparison retrieved', comparison);
});

export const getSavedSearchesController = asyncHandler(async (req: Request, res: Response) => {
  const searches = await SearchService.getSavedSearches(req.user!.id);
  return sendSuccess(res, 200, 'Saved searches retrieved', searches);
});

export const createSavedSearchController = asyncHandler(async (req: Request, res: Response) => {
  const savedSearch = await SearchService.createSavedSearch(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Saved search created', savedSearch);
});

export const updateSavedSearchController = asyncHandler(async (req: Request, res: Response) => {
  const updated = await SearchService.updateSavedSearch(req.user!.id, req.params.id, req.body);
  return sendSuccess(res, 200, 'Saved search updated', updated);
});

export const deleteSavedSearchController = asyncHandler(async (req: Request, res: Response) => {
  await SearchService.deleteSavedSearch(req.user!.id, req.params.id);
  return sendSuccess(res, 200, 'Saved search deleted');
});
