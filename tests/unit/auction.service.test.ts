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
      expect(result.auctions).toEqual([]);
      expect(result.meta).toBeDefined();
      expect(result.meta.total).toBe(0);
    });

    it('should return auctions for user owned properties', async () => {
      const propId = new Types.ObjectId();
      (Property.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockResolvedValue([{ _id: propId }]),
      });

      const mockAuctions = [{ _id: auctionId, title: 'Luxury Villa Auction' }];
      const queryChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue(mockAuctions),
          }),
        }),
      };
      (Auction.find as jest.Mock).mockReturnValue(queryChain);
      (Auction.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await AuctionService.getMyAuctions(userId);
      expect(result.auctions).toEqual(mockAuctions);
      expect(result.meta).toBeDefined();
      expect(result.meta.total).toBe(1);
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

    it('should revert property status to available when auction is cancelled and no other active auction exists', async () => {
      const propId = new Types.ObjectId();
      const mockAuction: any = {
        _id: auctionId,
        status: 'upcoming',
        startTime: new Date('2026-09-01T10:00:00Z'),
        endTime: new Date('2026-09-03T10:00:00Z'),
        property: {
          _id: propId,
          owner: userId,
        },
        save: jest.fn().mockResolvedValue(true),
      };

      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });
      (Auction.findOne as jest.Mock).mockResolvedValue(null);
      (Property.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const updated = await AuctionService.updateAuction(auctionId, userId, 'user', {
        status: 'cancelled',
      });

      expect(mockAuction.status).toBe('cancelled');
      expect(Property.updateOne).toHaveBeenCalledWith(
        { _id: propId, status: 'in-auction' },
        { $set: { status: 'available' } }
      );
    });
  });

  describe('createAuction', () => {
    it('should create an auction and transition property status to in-auction', async () => {
      const propId = new Types.ObjectId().toString();
      const mockProperty: any = {
        _id: propId,
        owner: userId,
        status: 'available',
        save: jest.fn().mockResolvedValue(true),
      };

      (Property.findById as jest.Mock).mockResolvedValue(mockProperty);
      (Auction.findOne as jest.Mock).mockResolvedValue(null);
      (Auction.create as jest.Mock).mockResolvedValue({
        _id: auctionId,
        title: 'Prime Commercial Auction',
        startingBid: 5000000,
        status: 'upcoming',
      });

      const result = await AuctionService.createAuction(userId, 'user', {
        property: propId,
        title: 'Prime Commercial Auction',
        startingBid: 5000000,
        minBidIncrement: 50000,
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 172800000),
      });

      expect(result._id).toBe(auctionId);
      expect(mockProperty.status).toBe('in-auction');
      expect(mockProperty.save).toHaveBeenCalled();
    });

    it('should create an auction with custom auctionId (e.g. SBI/2026/4S789)', async () => {
      const propId = new Types.ObjectId().toString();
      const mockProperty: any = {
        _id: propId,
        owner: userId,
        status: 'available',
        save: jest.fn().mockResolvedValue(true),
      };

      (Property.findById as jest.Mock).mockResolvedValue(mockProperty);
      (Auction.findOne as jest.Mock).mockResolvedValue(null);
      (Auction.create as jest.Mock).mockResolvedValue({
        _id: auctionId,
        auctionId: 'SBI/2026/4S789',
        title: 'SBI Bank Foreclosure Auction',
        startingBid: 7500000,
        status: 'upcoming',
      });

      const result = await AuctionService.createAuction(userId, 'user', {
        property: propId,
        auctionId: 'SBI/2026/4S789',
        title: 'SBI Bank Foreclosure Auction',
        startingBid: 7500000,
        minBidIncrement: 50000,
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 172800000),
      });

      expect((result as any).auctionId).toBe('SBI/2026/4S789');
      expect(Auction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          auctionId: 'SBI/2026/4S789',
        })
      );
    });

    it('should reject auction creation if property is sold or rented', async () => {
      const propId = new Types.ObjectId().toString();
      const mockProperty: any = {
        _id: propId,
        owner: userId,
        status: 'sold',
      };

      (Property.findById as jest.Mock).mockResolvedValue(mockProperty);

      await expect(
        AuctionService.createAuction(userId, 'user', {
          property: propId,
          title: 'Prime Auction',
          startingBid: 5000000,
          minBidIncrement: 50000,
          startTime: new Date(Date.now() + 86400000),
          endTime: new Date(Date.now() + 172800000),
        })
      ).rejects.toThrow(/already marked as sold/);
    });

    it('should reject auction creation if an active auction already exists on property', async () => {
      const propId = new Types.ObjectId().toString();
      const mockProperty: any = {
        _id: propId,
        owner: userId,
        status: 'in-auction',
      };

      (Property.findById as jest.Mock).mockResolvedValue(mockProperty);
      (Auction.findOne as jest.Mock).mockResolvedValue({ _id: 'existingAuction', status: 'active' });

      await expect(
        AuctionService.createAuction(userId, 'user', {
          property: propId,
          title: 'Prime Auction 2',
          startingBid: 5000000,
          minBidIncrement: 50000,
          startTime: new Date(Date.now() + 86400000),
          endTime: new Date(Date.now() + 172800000),
        })
      ).rejects.toThrow(/active or upcoming auction already exists/);
    });
  });

  describe('Document attachments & Brochure generation', () => {
    it('should attach a document to an auction', async () => {
      const mockAuction: any = {
        _id: auctionId,
        property: { _id: new Types.ObjectId(), owner: userId },
        documents: [],
        save: jest.fn().mockResolvedValue(true),
      };

      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });

      const doc = await AuctionService.addDocument(auctionId, userId, 'user', {
        name: 'Auction Notice 2026',
        url: 'https://example.com/notice.pdf',
        category: 'auction_notice',
      });

      expect(doc.name).toBe('Auction Notice 2026');
      expect(doc.category).toBe('auction_notice');
      expect(mockAuction.documents).toHaveLength(1);
      expect(mockAuction.save).toHaveBeenCalled();
    });

    it('should delete a document from an auction', async () => {
      const docId = new Types.ObjectId().toString();
      const mockAuction: any = {
        _id: auctionId,
        property: { _id: new Types.ObjectId(), owner: userId },
        documents: [{ _id: new Types.ObjectId(docId), name: 'Title Report', url: 'https://example.com/title.pdf' }],
        save: jest.fn().mockResolvedValue(true),
      };

      (Auction.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });

      const res = await AuctionService.deleteDocument(auctionId, docId, userId, 'user');
      expect(res.message).toContain('removed successfully');
      expect(mockAuction.documents).toHaveLength(0);
      expect(mockAuction.save).toHaveBeenCalled();
    });

    it('should dynamically generate a valid PDF brochure', async () => {
      const mockAuction: any = {
        _id: new Types.ObjectId(auctionId),
        title: 'Seaside Villa Auction',
        status: 'active',
        startTime: new Date('2026-09-01T10:00:00Z'),
        endTime: new Date('2026-09-02T18:00:00Z'),
        startingBid: 25000000,
        minBidIncrement: 100000,
        reservePrice: 30000000,
        currentHighestBid: 26000000,
        property: {
          title: 'Luxury Seaside Villa',
          propertyType: 'villa',
          listingType: 'sale',
          address: { locality: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana', pincode: '500033' },
          features: { areaSqFt: 4500, bedrooms: 4, bathrooms: 5, furnishing: 'fully-furnished' },
          amenities: ['Swimming Pool', 'Clubhouse', 'Private Garden'],
        },
        documents: [{ name: 'Auction Notice', category: 'auction_notice' }],
      };

      const queryMock = {
        populate: jest.fn().mockReturnThis(),
      };
      (queryMock.populate as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAuction),
      });
      (Auction.findById as jest.Mock).mockReturnValue(queryMock);

      const { buffer, filename } = await AuctionService.generateBrochure(auctionId);
      expect(filename).toBe('luxury_seaside_villa_auction_brochure.pdf');
      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.toString('utf-8')).toContain('%PDF-1.4');
      expect(buffer.toString('utf-8')).toContain('SEASIDE VILLA AUCTION');
    });
  });
});
