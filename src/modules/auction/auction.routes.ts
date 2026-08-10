import { Router } from 'express';
import {
  createAuctionController,
  registerAuctionController,
  placeBidController,
  getAuctionsController,
  getAuctionByIdController,
} from './auction.controller';
import { authenticate, validateRequest } from '../../middlewares';
import {
  createAuctionSchema,
  placeBidSchema,
  auctionQuerySchema,
} from './auction.validator';

const router = Router();

router.get('/', validateRequest({ query: auctionQuerySchema }), getAuctionsController);
router.get('/:id', getAuctionByIdController);

router.post(
  '/',
  authenticate,
  validateRequest({ body: createAuctionSchema }),
  createAuctionController
);

router.post('/:id/register', authenticate, registerAuctionController);

router.post(
  '/:id/bid',
  authenticate,
  validateRequest({ body: placeBidSchema }),
  placeBidController
);

export const auctionRoutes = router;
