import { Router } from 'express';
import {
  createTicketController,
  getUserTicketsController,
  getTicketByIdController,
  addReplyController,
  updateTicketStatusController,
  getAllTicketsController,
  escalateTicketController,
  getSlaBreachedTicketsController,
} from './support.controller';
import { authenticate, authorize, validateRequest, writeRateLimiter, optionalAuth } from '../../middlewares';
import {
  createTicketSchema,
  addReplySchema,
  updateTicketStatusSchema,
  escalateTicketSchema,
  ticketQuerySchema,
} from './support.validator';

const router = Router();

// Guest or Authenticated ticket submission
router.post(
  '/tickets',
  optionalAuth,
  writeRateLimiter,
  validateRequest({ body: createTicketSchema }),
  createTicketController
);

// Authenticated user's tickets
router.get(
  '/tickets/my-tickets',
  authenticate,
  validateRequest({ query: ticketQuerySchema }),
  getUserTicketsController
);

// Admin get SLA breached tickets
router.get(
  '/admin/tickets/sla-breached',
  authenticate,
  authorize('admin'),
  validateRequest({ query: ticketQuerySchema }),
  getSlaBreachedTicketsController
);

// Get single ticket details
router.get(
  '/tickets/:id',
  optionalAuth,
  getTicketByIdController
);

// Add reply to ticket
router.post(
  '/tickets/:id/reply',
  optionalAuth,
  writeRateLimiter,
  validateRequest({ body: addReplySchema }),
  addReplyController
);

// Escalate ticket priority
router.post(
  '/tickets/:id/escalate',
  optionalAuth,
  writeRateLimiter,
  validateRequest({ body: escalateTicketSchema }),
  escalateTicketController
);

// Update ticket status (Support Staff & Admin only)
router.patch(
  '/tickets/:id/status',
  authenticate,
  authorize('admin', 'agent'),
  validateRequest({ body: updateTicketStatusSchema }),
  updateTicketStatusController
);

// Admin get all tickets
router.get(
  '/admin/tickets',
  authenticate,
  authorize('admin'),
  validateRequest({ query: ticketQuerySchema }),
  getAllTicketsController
);

export const supportRoutes = router;
