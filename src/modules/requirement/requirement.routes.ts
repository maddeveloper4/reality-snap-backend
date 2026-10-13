import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middlewares';
import { validateRequest } from '../../middlewares/validate.middleware';
import { asyncHandler } from '../../utils/async-handler.utils';
import {
  createRequirement,
  getRequirements,
  getMyRequirements,
  updateRequirement,
  deleteRequirement,
  pitchRequirement
} from './requirement.controller';
import {
  createRequirementSchema,
  updateRequirementSchema,
  requirementQuerySchema
} from './requirement.validator';

export const requirementRoutes = Router();

// Public requirement submission (for guests or unauthenticated buyers)
requirementRoutes.post(
  '/public',
  validateRequest({ body: createRequirementSchema }),
  asyncHandler(createRequirement as any)
);

requirementRoutes.use(authenticate);

// All users can view their own and create
requirementRoutes.post('/', validateRequest({ body: createRequirementSchema }), asyncHandler(createRequirement as any));
requirementRoutes.get('/me', asyncHandler(getMyRequirements as any));

// Only buyers should probably be making these, but let's allow updating their own
requirementRoutes.patch('/:id', validateRequest({ body: updateRequirementSchema }), asyncHandler(updateRequirement as any));
requirementRoutes.delete('/:id', asyncHandler(deleteRequirement as any));

// Agents, builders, admins can view all and pitch
requirementRoutes.get(
  '/',
  authorizeRoles('agent', 'builder', 'vendor', 'admin'),
  validateRequest({ query: requirementQuerySchema }),
  asyncHandler(getRequirements as any)
);

requirementRoutes.post(
  '/:id/pitch',
  authorizeRoles('agent', 'builder', 'vendor', 'admin'),
  asyncHandler(pitchRequirement as any)
);
