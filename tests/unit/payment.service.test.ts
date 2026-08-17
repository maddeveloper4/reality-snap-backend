import { PaymentService } from '../../src/modules/payment/payment.service';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/payment/transaction.model');
jest.mock('../../src/modules/payment/subscription.model');

describe('Unit: PaymentService', () => {
  const validUserId = '507f1f77bcf86cd799439011';
  const validSubId = '507f1f77bcf86cd799439022';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrder', () => {
    it('should create transaction order with server-side price map', async () => {
      (Transaction.create as jest.Mock).mockResolvedValue({});

      const result = await PaymentService.createOrder(validUserId, {
        plan: 'gold',
        billingCycle: 'monthly',
      });

      expect(result.amount).toBe(2499);
      expect(result.plan).toBe('gold');
      expect(Transaction.create).toHaveBeenCalled();
    });

    it('should throw error for invalid plan', async () => {
      await expect(
        PaymentService.createOrder(validUserId, {
          plan: 'invalid_plan' as any,
          billingCycle: 'monthly',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('cancelSubscription', () => {
    it('should cancel subscription if found', async () => {
      const fakeSub = {
        _id: validSubId,
        status: 'active',
        save: jest.fn().mockResolvedValue(true),
      };
      (Subscription.findOne as jest.Mock).mockResolvedValue(fakeSub);

      const result = await PaymentService.cancelSubscription(validUserId, validSubId);

      expect(fakeSub.status).toBe('cancelled');
      expect(fakeSub.save).toHaveBeenCalled();
      expect(result.message).toContain('cancelled successfully');
    });
  });
});
