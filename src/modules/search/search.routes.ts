import { Router } from 'express';
import {
  globalSearchController,
  autocompleteController,
  getFrequentSearchesController,
  getNearbyPlacesController,
  comparePropertiesController,
  getSavedSearchesController,
  createSavedSearchController,
  updateSavedSearchController,
  deleteSavedSearchController,
} from './search.controller';
import { getPropertiesController } from '../property/property.controller';
import { propertyQuerySchema } from '../property/property.validator';
import { authenticate, validateRequest, cacheResponse } from '../../middlewares';
import {
  globalSearchSchema,
  autocompleteQuerySchema,
  getNearbyPlacesSchema,
  propertyCompareSchema,
  createSavedSearchSchema,
  updateSavedSearchSchema,
} from './search.validator';

export const searchRoutes = Router();
export const savedSearchRoutes = Router();
export const comparisonRoutes = Router();

// Search endpoints
searchRoutes.get('/', cacheResponse('search:global', 120), validateRequest({ query: globalSearchSchema }), globalSearchController);
searchRoutes.get('/properties', cacheResponse('property:list', 120), validateRequest({ query: propertyQuerySchema }), getPropertiesController);
searchRoutes.get('/autocomplete', cacheResponse('search:global', 300), validateRequest({ query: autocompleteQuerySchema }), autocompleteController);
searchRoutes.get('/frequent', cacheResponse('search:frequent', 300), getFrequentSearchesController);
searchRoutes.get('/nearby-places', cacheResponse('search:nearby', 300), validateRequest({ query: getNearbyPlacesSchema }), getNearbyPlacesController);

// Comparison endpoints
comparisonRoutes.post('/', validateRequest({ body: propertyCompareSchema }), comparePropertiesController);

// Saved Searches endpoints
savedSearchRoutes.use(authenticate);
savedSearchRoutes.get('/', getSavedSearchesController);
savedSearchRoutes.post('/', validateRequest({ body: createSavedSearchSchema }), createSavedSearchController);
savedSearchRoutes.patch('/:id', validateRequest({ body: updateSavedSearchSchema }), updateSavedSearchController);
savedSearchRoutes.put('/:id', validateRequest({ body: updateSavedSearchSchema }), updateSavedSearchController);
savedSearchRoutes.delete('/:id', deleteSavedSearchController);


