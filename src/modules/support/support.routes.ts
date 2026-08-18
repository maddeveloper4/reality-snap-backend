import { Router } from 'express';
import {
  createTicketController,
  getUserTicketsController,
  getTicketByIdController,
  addReplyController,
  updateTicketStatusController,
  getAllTicketsController,
} from './support.controller';
import { authenticate, authorize, validateRequest, writeRateLimiter, optionalAuth } from '../../middlewares';
import {
  createTicketSchema,
  addReplySchema,
  updateTicketStatusSchema,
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
