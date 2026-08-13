import { Router } from 'express';
import {
  createLeadController,
  getLeadsController,
  updateLeadStatusController,
  getMarketplaceLeadsController,
  purchaseLeadController,
} from './lead.controller';
import { authenticate, validateRequest, leadRateLimiter } from '../../middlewares';
import { createLeadSchema, updateLeadStatusSchema, leadQuerySchema } from './lead.validator';

const router = Router();

router.post('/', leadRateLimiter, validateRequest({ body: createLeadSchema }), createLeadController);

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

router.get('/marketplace', authenticate, getMarketplaceLeadsController);
router.post('/marketplace/:id/purchase', authenticate, purchaseLeadController);

router.patch(
  '/:id/status',
  authenticate,
  validateRequest({ body: updateLeadStatusSchema }),
  updateLeadStatusController
);

export const leadRoutes = router;
