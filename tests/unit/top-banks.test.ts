import { Request, Response } from 'express';
import { AuctionService } from '../../src/modules/auction/auction.service';
import { PropertyService } from '../../src/modules/property/property.service';
import { Auction } from '../../src/modules/auction/auction.model';
import { getTopBanksController as getAuctionTopBanksController } from '../../src/modules/auction/auction.controller';
import { getTopBanksController as getPropertyTopBanksController } from '../../src/modules/property/property.controller';

jest.mock('../../src/modules/auction/auction.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/payment/transaction.model');
jest.mock('../../src/socket');

describe('Unit: Top Banks Endpoint & Aggregation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('AuctionService.getTopBanks', () => {
    it('should execute aggregation pipeline with default status and limit', async () => {
      const mockAggregateResult = [
        { bankName: 'State Bank of India', propertyCount: 48 },
        { bankName: 'Bank of Baroda', propertyCount: 36 },
        { bankName: 'Canara Bank', propertyCount: 28 },
        { bankName: 'Unknown Financial Co', propertyCount: 5 },
      ];

      (Auction.aggregate as jest.Mock).mockResolvedValue(mockAggregateResult);

      const result = await AuctionService.getTopBanks();

      expect(Auction.aggregate).toHaveBeenCalledTimes(1);
      const pipeline = (Auction.aggregate as jest.Mock).mock.calls[0][0];

      // Verify pipeline stages
      expect(pipeline[0].$match).toEqual({
        'bankDetails.name': { $exists: true, $ne: null },
        status: { $in: ['upcoming', 'active'] },
      });

      // Verify trimming and filtering empty strings
      expect(pipeline[1].$project.trimmedBankName).toBeDefined();
      expect(pipeline[2].$match).toEqual({ trimmedBankName: { $ne: '' } });

      // Verify grouping
      expect(pipeline[3].$group).toEqual({
        _id: '$trimmedBankName',
        propertyCount: { $sum: 1 },
      });

      // Verify sorting descending by propertyCount
      expect(pipeline[4].$sort).toEqual({
        propertyCount: -1,
        _id: 1,
      });

      // Verify default limit of 20
      expect(pipeline[5].$limit).toBe(20);

      // Verify enrichment of logos and domains
      expect(result).toHaveLength(4);
      expect(result[0]).toEqual({
        bankName: 'State Bank of India',
        propertyCount: 48,
        logoUrl: '/images/banks/sbi-logo.png',
        domain: 'onlinesbi.sbi',
      });
      expect(result[1]).toEqual({
        bankName: 'Bank of Baroda',
        propertyCount: 36,
        logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=bankofbaroda.in',
        domain: 'bankofbaroda.in',
      });
      expect(result[2]).toEqual({
        bankName: 'Canara Bank',
        propertyCount: 28,
        logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=canarabank.com',
        domain: 'canarabank.com',
      });
      // Unknown bank should not have logoUrl or domain
      expect(result[3]).toEqual({
        bankName: 'Unknown Financial Co',
        propertyCount: 5,
      });
    });

    it('should clamp limit parameter between 1 and 100', async () => {
      (Auction.aggregate as jest.Mock).mockResolvedValue([]);

      // Test limit > 100 clamped to 100
      await AuctionService.getTopBanks(200);
      let pipeline = (Auction.aggregate as jest.Mock).mock.calls[0][0];
      expect(pipeline[5].$limit).toBe(100);

      // Test limit < 1 clamped to 1
      await AuctionService.getTopBanks(-5);
      pipeline = (Auction.aggregate as jest.Mock).mock.calls[1][0];
      expect(pipeline[5].$limit).toBe(1);

      // Test explicit valid limit
      await AuctionService.getTopBanks(5);
      pipeline = (Auction.aggregate as jest.Mock).mock.calls[2][0];
      expect(pipeline[5].$limit).toBe(5);
    });

    it('should apply status filter correctly when status is "all" or specific', async () => {
      (Auction.aggregate as jest.Mock).mockResolvedValue([]);

      // Test status = "all"
      await AuctionService.getTopBanks(10, 'all');
      let pipeline = (Auction.aggregate as jest.Mock).mock.calls[0][0];
      expect(pipeline[0].$match.status).toEqual({ $ne: 'cancelled' });

      // Test explicit status = "upcoming"
      await AuctionService.getTopBanks(10, 'upcoming');
      pipeline = (Auction.aggregate as jest.Mock).mock.calls[1][0];
      expect(pipeline[0].$match.status).toBe('upcoming');
    });
  });

  describe('PropertyService.getTopBanks delegation', () => {
    it('should delegate to AuctionService.getTopBanks', async () => {
      const spy = jest.spyOn(AuctionService, 'getTopBanks').mockResolvedValue([
        { bankName: 'Axis Bank', propertyCount: 15 },
      ]);

      const result = await PropertyService.getTopBanks(10, 'active');
      expect(spy).toHaveBeenCalledWith(10, 'active');
      expect(result).toEqual([{ bankName: 'Axis Bank', propertyCount: 15 }]);
    });
  });

  describe('getTopBanksController', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let jsonFn: jest.Mock;
    let statusFn: jest.Mock;

    beforeEach(() => {
      jsonFn = jest.fn();
      statusFn = jest.fn().mockReturnValue({ json: jsonFn });
      mockRequest = {
        query: { limit: '5' },
      };
      mockResponse = {
        status: statusFn,
      };
    });

    it('should return 200 with top banks list from Auction module controller', async () => {
      jest.spyOn(AuctionService, 'getTopBanks').mockResolvedValue([
        { bankName: 'ICICI Bank', propertyCount: 22, logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=icicibank.com', domain: 'icicibank.com' },
      ]);

      await getAuctionTopBanksController(mockRequest as Request, mockResponse as Response, jest.fn());

      expect(statusFn).toHaveBeenCalledWith(200);
      expect(jsonFn).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Top banks retrieved successfully',
          data: expect.arrayContaining([
            expect.objectContaining({
              bankName: 'ICICI Bank',
              propertyCount: 22,
            }),
          ]),
        })
      );
    });

    it('should return 200 with top banks list from Property module controller', async () => {
      jest.spyOn(PropertyService, 'getTopBanks').mockResolvedValue([
        { bankName: 'HDFC Bank', propertyCount: 18, logoUrl: 'https://www.google.com/s2/favicons?sz=128&domain=hdfcbank.com', domain: 'hdfcbank.com' },
      ]);

      await getPropertyTopBanksController(mockRequest as Request, mockResponse as Response, jest.fn());

      expect(statusFn).toHaveBeenCalledWith(200);
      expect(jsonFn).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Top banks retrieved successfully',
          data: expect.arrayContaining([
            expect.objectContaining({
              bankName: 'HDFC Bank',
              propertyCount: 18,
            }),
          ]),
        })
      );
    });
  });
});
