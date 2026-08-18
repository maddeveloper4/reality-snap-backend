import { Router } from 'express';
import {
  createLeadController,
  getLeadsController,
  getLeadByIdController,
  updateLeadStatusController,
  getMarketplaceLeadsController,
  purchaseLeadController,
  deleteLeadController,
  exportLeadsController,
} from './lead.controller';
import { authenticate, authorizeRoles, validateRequest, leadRateLimiter } from '../../middlewares';
import {
  createLeadSchema,
  updateLeadStatusSchema,
  leadQuerySchema,
  marketplaceQuerySchema,
} from './lead.validator';

const router = Router();

// Public / Buyer Inquiry Submission
router.post(
  '/',
  leadRateLimiter,
  validateRequest({ body: createLeadSchema }),
  createLeadController
);

// Authenticated Lead Management
router.get(
  '/',
  authenticate,
  validateRequest({ query: leadQuerySchema }),
  getLeadsController
);

router.get(
  '/my-leads',
  authenticate,
  validateRequest({ query: leadQuerySchema }),
  getLeadsController
);

router.get('/export', authenticate, exportLeadsController);

// Lead Marketplace Endpoints
router.get(
  '/marketplace',
  authenticate,
  validateRequest({ query: marketplaceQuerySchema }),
  getMarketplaceLeadsController
);

router.post(
  '/marketplace/:id/purchase',
  authenticate,
  authorizeRoles('agent', 'builder', 'admin'),
  purchaseLeadController
);

// Individual Lead Operations
router.get('/:id', authenticate, getLeadByIdController);

router.patch(
  '/:id/status',
  authenticate,
  validateRequest({ body: updateLeadStatusSchema }),
  updateLeadStatusController
);

router.delete('/:id', authenticate, deleteLeadController);

export const leadRoutes = router;
