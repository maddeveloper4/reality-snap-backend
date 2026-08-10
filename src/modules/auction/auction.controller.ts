import { Request, Response } from 'express';
import { AuctionService } from './auction.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const createAuctionController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.createAuction(
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 201, 'Auction created successfully', auction);
});

export const registerAuctionController = asyncHandler(async (req: Request, res: Response) => {
  const registration = await AuctionService.registerForAuction(
    req.params.id,
    req.user!.id,
    req.body.depositTransactionId
  );
  return sendSuccess(res, 200, 'Registered for auction successfully', registration);
});

export const placeBidController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.placeBid(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'Bid placed successfully', auction);
});

export const getAuctionsController = asyncHandler(async (req: Request, res: Response) => {
  const { auctions, meta } = await AuctionService.getAuctions(req.query as any);
  return sendSuccess(res, 200, 'Auctions list retrieved', auctions, meta);
});

export const getAuctionByIdController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.getAuctionById(req.params.id);
  return sendSuccess(res, 200, 'Auction details retrieved', auction);
});
