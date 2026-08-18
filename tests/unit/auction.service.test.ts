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
});
