import { Router } from 'express';
import {
  createAuctionController,
  registerAuctionController,
  placeBidController,
  getAuctionsController,
  getAuctionByIdController,
} from './auction.controller';
import { authenticate, validateRequest, cacheResponse } from '../../middlewares';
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
  '/:id/bid',
  authenticate,
  validateRequest({ body: placeBidSchema }),
  placeBidController
);

export const auctionRoutes = router;
