import { Router } from 'express';
import {
  globalSearchController,
  autocompleteController,
  comparePropertiesController,
  getSavedSearchesController,
  createSavedSearchController,
  updateSavedSearchController,
  deleteSavedSearchController,
} from './search.controller';
import { authenticate, validateRequest } from '../../middlewares';
import {
  globalSearchSchema,
  propertyCompareSchema,
  createSavedSearchSchema,
} from './search.validator';

export const searchRoutes = Router();
export const savedSearchRoutes = Router();
export const comparisonRoutes = Router();

// Search endpoints
searchRoutes.get('/', validateRequest({ query: globalSearchSchema }), globalSearchController);
searchRoutes.get('/autocomplete', autocompleteController);

// Comparison endpoints
comparisonRoutes.post('/', validateRequest({ body: propertyCompareSchema }), comparePropertiesController);

// Saved Searches endpoints
savedSearchRoutes.use(authenticate);
savedSearchRoutes.get('/', getSavedSearchesController);
savedSearchRoutes.post('/', validateRequest({ body: createSavedSearchSchema }), createSavedSearchController);
savedSearchRoutes.patch('/:id', updateSavedSearchController);
savedSearchRoutes.delete('/:id', deleteSavedSearchController);
