import { Router } from 'express';
import { Types } from 'mongoose';
import {
  createAuctionController,
  registerAuctionController,
  placeBidController,
  getAuctionsController,
  getAuctionByIdController,
  getMyAuctionsController,
  updateAuctionController,
  lockEmdController,
  getMyAuctionRegistrationController,
  getAuctionRegistrationsController,
  settleEscrowController,
  downloadAuctionBrochureController,
  addAuctionDocumentController,
  deleteAuctionDocumentController,
  getWonAuctionsController,
  completeAuctionController,
  deleteAuctionController,
  getTopBanksController,
} from './auction.controller';
import { Auction } from './auction.model';
import { createLeadController } from '../lead/lead.controller';
import { authenticate, authorize, optionalAuth, validateRequest, cacheResponse } from '../../middlewares';
import { asyncHandler, AppError } from '../../utils';
import {
  createAuctionSchema,
  updateAuctionSchema,
  placeBidSchema,
  auctionQuerySchema,
  topBanksQuerySchema,
  lockEmdSchema,
  settleEscrowSchema,
  addAuctionDocumentSchema,
} from './auction.validator';

const router = Router();

router.get(
  '/upcoming',
  (req, _res, next) => {
    req.query.status = 'upcoming';
    next();
  },
  validateRequest({ query: auctionQuerySchema }),
  cacheResponse('auction:list', 60),
  getAuctionsController
);
router.get('/my-auctions', authenticate, getMyAuctionsController);
router.get('/won', authenticate, getWonAuctionsController);
router.get(
  '/top-banks',
  cacheResponse('auction:top-banks', 120),
  validateRequest({ query: topBanksQuerySchema }),
  getTopBanksController
);
router.get('/', cacheResponse('auction:list', 60), validateRequest({ query: auctionQuerySchema }), getAuctionsController);
router.get('/:id', cacheResponse('auction:detail', 30), getAuctionByIdController);
router.get('/:id/brochure', downloadAuctionBrochureController);

router.post(
  '/',
  authenticate,
  validateRequest({ body: createAuctionSchema }),
  createAuctionController
);

router.put(
  '/:id',
  authenticate,
  validateRequest({ body: updateAuctionSchema }),
  updateAuctionController
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  deleteAuctionController
);

router.patch('/:id/complete', authenticate, completeAuctionController);
router.post('/:id/complete', authenticate, completeAuctionController);

// --- Auction Document Management ---
router.post(
  '/:id/documents',
  authenticate,
  validateRequest({ body: addAuctionDocumentSchema }),
  addAuctionDocumentController
);

router.delete('/:id/documents/:docId', authenticate, deleteAuctionDocumentController);

router.post('/:id/register', authenticate, registerAuctionController);

// --- EMD Escrow & Bidder Registration ---
router.post(
  ['/:id/emd/lock', '/:id/lock-emd'],
  authenticate,
  validateRequest({ body: lockEmdSchema }),
  lockEmdController
);

router.get('/:id/my-registration', authenticate, getMyAuctionRegistrationController);

router.get('/:id/registrations', authenticate, getAuctionRegistrationsController);

router.post(
  ['/:id/emd/settle/:registrationId', '/:id/registrations/:registrationId/settle'],
  authenticate,
  validateRequest({ body: settleEscrowSchema }),
  settleEscrowController
);

router.post(
  '/:id/inquire',
  optionalAuth,
  asyncHandler(async (req, _res, next) => {
    if (!Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid auction ID format', 400);
    }
    const auction = await Auction.findById(req.params.id);
    if (!auction) {
      throw new AppError('Auction not found', 404);
    }
    req.body = {
      property: auction?.property?.toString() || undefined,
      name: req.body.name || (req as any).user?.name || 'Auction Inquiry',
      email: req.body.email || (req as any).user?.email,
      phone: req.body.phone || (req as any).user?.phone,
      message: req.body.message || `Inquiry for Auction ${auction.title || req.params.id}`,
      ...req.body,
    };
    next();
  }),
  createLeadController
);

router.post(
  '/:id/bid',
  authenticate,
  validateRequest({ body: placeBidSchema }),
  placeBidController
);

export const auctionRoutes = router;

