import { AuctionService } from '../../src/modules/auction/auction.service';
import { Auction } from '../../src/modules/auction/auction.model';
import { AuctionRegistration } from '../../src/modules/auction/auction-registration.model';
import { Property } from '../../src/modules/property/property.model';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/auction/auction.model');
jest.mock('../../src/modules/auction/auction-registration.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/payment/transaction.model');
jest.mock('../../src/socket');

describe('Unit: AuctionService', () => {
  const userId = new Types.ObjectId().toString();
  const auctionId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerForAuction', () => {
    it('should register with status pending when no deposit transaction ID is provided', async () => {
      (Auction.findById as jest.Mock).mockResolvedValue({ _id: auctionId });
      (AuctionRegistration.findOne as jest.Mock).mockResolvedValue(null);
      (AuctionRegistration.create as jest.Mock).mockResolvedValue({
        _id: 'reg123',
        status: 'pending',
        depositPaid: false,
      });

      const result = await AuctionService.registerForAuction(auctionId, userId);
      expect(result.status).toBe('pending');
      expect(result.depositPaid).toBe(false);
      expect(AuctionRegistration.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'pending',
          depositPaid: false,
        })
      );
    });

    it('should reject registration with 400 when fake deposit transaction ID is supplied', async () => {
      const fakeTxId = new Types.ObjectId().toString();
      (Auction.findById as jest.Mock).mockResolvedValue({ _id: auctionId });
      (AuctionRegistration.findOne as jest.Mock).mockResolvedValue(null);
      (Transaction.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        AuctionService.registerForAuction(auctionId, userId, fakeTxId)
      ).rejects.toThrow(AppError);
    });

    it('should approve registration when valid successful deposit transaction exists', async () => {
      const validTxId = new Types.ObjectId().toString();
      (Auction.findById as jest.Mock).mockResolvedValue({ _id: auctionId });
      (AuctionRegistration.findOne as jest.Mock).mockResolvedValue(null);
      (Transaction.findOne as jest.Mock).mockResolvedValue({
        _id: validTxId,
        user: userId,
        status: 'success',
      });
      (AuctionRegistration.create as jest.Mock).mockResolvedValue({
        _id: 'reg123',
        status: 'approved',
        depositPaid: true,
      });

      const result = await AuctionService.registerForAuction(auctionId, userId, validTxId);
      expect(result.status).toBe('approved');
      expect(result.depositPaid).toBe(true);
      expect(AuctionRegistration.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'approved',
          depositPaid: true,
        })
      );
    });
  });

  describe('getMyAuctions', () => {
    it('should return empty array if user has no properties', async () => {
      (Property.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue([]),
      });

      const result = await AuctionService.getMyAuctions(userId);
      expect(result).toEqual([]);
    });

    it('should return auctions for user owned properties', async () => {
      const propId = new Types.ObjectId();
      (Property.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue([{ _id: propId }]),
      });

      const mockAuctions = [{ _id: auctionId, title: 'Luxury Villa Auction' }];
      const queryChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue(mockAuctions),
      };
      (Auction.find as jest.Mock).mockReturnValue(queryChain);

      const result = await AuctionService.getMyAuctions(userId);
      expect(result).toEqual(mockAuctions);
      expect(Auction.find).toHaveBeenCalledWith({
        property: { $in: [propId] },
      });
    });
  });

  describe('updateAuction', () => {
    it('should update auction fields successfully for the property owner', async () => {
      const mockAuction: any = {
        _id: auctionId,
        title: 'Original Title',
        startingBid: 100000,
        currentHighestBid: 100000,
        status: 'upcoming',
        startTime: new Date('2026-09-01T10:00:00Z'),
        endTime: new Date('2026-09-02T10:00:00Z'),
        property: {
          _id: new Types.ObjectId(),
          owner: userId,
        },
        save: jest.fn().mockResolvedValue(true),
      };

      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });

      const updated = await AuctionService.updateAuction(auctionId, userId, 'user', {
        title: 'Updated Auction Title',
        reservePrice: 200000,
        endTime: new Date('2026-09-03T10:00:00Z'),
      });

      expect(mockAuction.title).toBe('Updated Auction Title');
      expect(mockAuction.reservePrice).toBe(200000);
      expect(mockAuction.save).toHaveBeenCalled();
      expect(updated).toBe(mockAuction);
    });

    it('should throw 404 if auction is not found', async () => {
      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(null),
      });

      await expect(
        AuctionService.updateAuction(auctionId, userId, 'user', { title: 'New Title' })
      ).rejects.toThrow(AppError);
    });

    it('should throw 403 if user is not the owner or admin', async () => {
      const otherUserId = new Types.ObjectId().toString();
      const mockAuction: any = {
        _id: auctionId,
        property: {
          _id: new Types.ObjectId(),
          owner: otherUserId,
        },
      };

      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });

      await expect(
        AuctionService.updateAuction(auctionId, userId, 'user', { title: 'New Title' })
      ).rejects.toThrow(AppError);
    });

    it('should throw 400 if endTime is before startTime', async () => {
      const mockAuction: any = {
        _id: auctionId,
        startTime: new Date('2026-09-02T10:00:00Z'),
        endTime: new Date('2026-09-03T10:00:00Z'),
        property: {
          _id: new Types.ObjectId(),
          owner: userId,
        },
        save: jest.fn().mockResolvedValue(true),
      };

      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });

      await expect(
        AuctionService.updateAuction(auctionId, userId, 'user', {
          endTime: new Date('2026-09-01T10:00:00Z'),
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw 400 if modifying startingBid after active bids have been placed', async () => {
      const mockAuction: any = {
        _id: auctionId,
        startingBid: 100000,
        currentHighestBid: 150000,
        highestBidder: new Types.ObjectId(),
        status: 'active',
        startTime: new Date('2026-09-01T10:00:00Z'),
        endTime: new Date('2026-09-03T10:00:00Z'),
        property: {
          _id: new Types.ObjectId(),
          owner: userId,
        },
        save: jest.fn().mockResolvedValue(true),
      };

      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });

      await expect(
        AuctionService.updateAuction(auctionId, userId, 'user', {
          startingBid: 120000,
        })
      ).rejects.toThrow(AppError);
    });
  });
});
