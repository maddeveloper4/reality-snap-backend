import { Request, Response } from 'express';
import { AuctionService } from './auction.service';
import { sendSuccess, asyncHandler, cacheInvalidateNamespace, CACHE_KEYS } from '../../utils';

export const createAuctionController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.createAuction(
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
  return sendSuccess(res, 201, 'Auction created successfully', auction);
});

export const registerAuctionController = asyncHandler(async (req: Request, res: Response) => {
  const registration = await AuctionService.registerForAuction(
    req.params.id,
    req.user!.id,
    req.body.depositTransactionId
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, 'Registered for auction successfully', registration);
});

export const placeBidController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.placeBid(req.params.id, req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, 'Bid placed successfully', auction);
});

export const getAuctionsController = asyncHandler(async (req: Request, res: Response) => {
  const { auctions, meta } = await AuctionService.getAuctions(req.query as any);
  return sendSuccess(res, 200, 'Auctions list retrieved', auctions, meta);
});

export const getTopBanksController = asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const status = req.query.status as string | undefined;
  const topBanks = await AuctionService.getTopBanks(limit, status);
  return sendSuccess(res, 200, 'Top banks retrieved successfully', topBanks);
});

export const getAuctionByIdController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.getAuctionById(req.params.id);
  return sendSuccess(res, 200, 'Auction details retrieved', auction);
});

export const getMyAuctionsController = asyncHandler(async (req: Request, res: Response) => {
  const { auctions, meta } = await AuctionService.getMyAuctions(req.user!.id, req.query);
  return sendSuccess(res, 200, 'My auctions retrieved', auctions, meta);
});

export const updateAuctionController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.updateAuction(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, 'Auction updated successfully', auction);
});

export const lockEmdController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuctionService.lockEmdDeposit(req.params.id, req.user!.id, req.body);
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, result.message, result.registration);
});

export const getMyAuctionRegistrationController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuctionService.getMyAuctionRegistration(req.params.id, req.user!.id);
  return sendSuccess(res, 200, 'Registration details retrieved', result);
});

export const getAuctionRegistrationsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuctionService.getAuctionRegistrations(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  return sendSuccess(res, 200, 'Auction registrations retrieved', result);
});

export const settleEscrowController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuctionService.settleEscrow(
    req.params.id,
    req.params.registrationId,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, result.message, result.registration);
});

export const downloadAuctionBrochureController = asyncHandler(async (req: Request, res: Response) => {
  const { buffer, filename } = await AuctionService.generateBrochure(req.params.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  return res.send(buffer);
});

export const addAuctionDocumentController = asyncHandler(async (req: Request, res: Response) => {
  const doc = await AuctionService.addDocument(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 201, 'Document attached to auction successfully', doc);
});

export const deleteAuctionDocumentController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuctionService.deleteDocument(
    req.params.id,
    req.params.docId,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, result.message);
});

export const getWonAuctionsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuctionService.getWonAuctions(req.user!.id, req.query as any);
  return res.status(200).json({
    success: true,
    data: result.data,
    pagination: result.pagination,
  });
});

export const completeAuctionController = asyncHandler(async (req: Request, res: Response) => {
  const auction = await AuctionService.completeAuction(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, 'Auction completed successfully', auction);
});

export const deleteAuctionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuctionService.deleteAuction(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
  await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  return sendSuccess(res, 200, result.message);
});

