import { Router } from 'express';
import {
  createAuctionController,
  registerAuctionController,
  placeBidController,
  getAuctionsController,
  getAuctionByIdController,
} from './auction.controller';
import { Auction } from './auction.model';
import { createLeadController } from '../lead/lead.controller';
import { authenticate, validateRequest, cacheResponse } from '../../middlewares';
import { asyncHandler } from '../../utils';
import {
  createAuctionSchema,
  placeBidSchema,
  auctionQuerySchema,
} from './auction.validator';

const router = Router();

router.get('/upcoming', cacheResponse('auction:list', 60), (req, res, next) => {
  req.query.status = 'upcoming';
  return getAuctionsController(req, res, next);
});
router.get('/', cacheResponse('auction:list', 60), validateRequest({ query: auctionQuerySchema }), getAuctionsController);
router.get('/:id', cacheResponse('auction:detail', 30), getAuctionByIdController);

router.post(
  '/',
  authenticate,
  validateRequest({ body: createAuctionSchema }),
  createAuctionController
);

router.post('/:id/register', authenticate, registerAuctionController);

router.post(
  '/:id/inquire',
  asyncHandler(async (req, _res, next) => {
    const auction = await Auction.findById(req.params.id);
    req.body = {
      property: auction?.property?.toString() || undefined,
      name: req.body.name || 'Auction Inquiry',
      email: req.body.email || 'bidder@example.com',
      phone: req.body.phone || '9999999999',
      message: req.body.message || `Inquiry for Auction ${req.params.id}`,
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

