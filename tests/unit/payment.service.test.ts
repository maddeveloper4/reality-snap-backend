import { PaymentService } from '../../src/modules/payment/payment.service';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { Property } from '../../src/modules/property/property.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/payment/transaction.model');
jest.mock('../../src/modules/payment/subscription.model');
jest.mock('../../src/modules/property/property.model');

describe('Unit: PaymentService', () => {
  const validUserId = new Types.ObjectId().toString();
  const validSubId = new Types.ObjectId().toString();
  const validPropertyId = new Types.ObjectId().toString();
  const mockOrderId = 'order_test_123456';
  const mockPaymentId = 'pay_test_987654';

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

    it('should throw error for invalid plan tier or cycle', async () => {
      await expect(
        PaymentService.createOrder(validUserId, {
          plan: 'invalid_plan' as any,
          billingCycle: 'monthly',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('verifyPayment', () => {
    it('should throw 404 if transaction is not found', async () => {
      (Transaction.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        PaymentService.verifyPayment(validUserId, {
          razorpayOrderId: mockOrderId,
          razorpayPaymentId: mockPaymentId,
          razorpaySignature: 'mock_signature',
          plan: 'gold',
          billingCycle: 'monthly',
        })
      ).rejects.toThrow(AppError);
    });

    it('should return existing subscription on duplicate verify call (idempotency)', async () => {
      const mockTrans = { razorpayOrderId: mockOrderId, amount: 2499 };
      const mockSub = { _id: validSubId, status: 'active', plan: 'gold' };

      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);
      (Subscription.findOne as jest.Mock).mockResolvedValue(mockSub);

      const result = await PaymentService.verifyPayment(validUserId, {
        razorpayOrderId: mockOrderId,
        razorpayPaymentId: mockPaymentId,
        razorpaySignature: 'mock_signature',
        plan: 'gold',
        billingCycle: 'monthly',
      });

      expect(result.subscription).toEqual(mockSub);
      expect(result.transaction).toEqual(mockTrans);
    });

    it('should throw 400 on price mismatch (financial integrity protection)', async () => {
      const mockTrans = { razorpayOrderId: mockOrderId, amount: 100 }; // 100 instead of 2499
      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);
      (Subscription.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        PaymentService.verifyPayment(validUserId, {
          razorpayOrderId: mockOrderId,
          razorpayPaymentId: mockPaymentId,
          razorpaySignature: 'mock_signature',
          plan: 'gold',
          billingCycle: 'monthly',
        })
      ).rejects.toThrow('Financial Integrity Error: Price mismatch detected');
    });

    it('should verify payment and create active subscription doc', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockTrans = {
        razorpayOrderId: mockOrderId,
        amount: 2499,
        status: 'pending',
        save: mockSave,
      };
      const mockSub = {
        _id: validSubId,
        plan: 'gold',
        billingCycle: 'monthly',
        status: 'active',
      };

      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);
      (Subscription.findOne as jest.Mock).mockResolvedValue(null);
      (Subscription.create as jest.Mock).mockResolvedValue(mockSub);

      const result = await PaymentService.verifyPayment(validUserId, {
        razorpayOrderId: mockOrderId,
        razorpayPaymentId: mockPaymentId,
        razorpaySignature: 'mock_signature',
        plan: 'gold',
        billingCycle: 'monthly',
      });

      expect(mockTrans.status).toBe('success');
      expect(result.subscription).toBeDefined();
    });
  });

  describe('handleWebhook', () => {
    it('should process payment.captured event and activate subscription', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockTrans = {
        user: new Types.ObjectId(validUserId),
        razorpayOrderId: mockOrderId,
        amount: 2499,
        status: 'pending',
        save: mockSave,
      };
      const mockSub = { _id: validSubId, status: 'active', plan: 'gold' };

      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);
      (Subscription.findOne as jest.Mock).mockResolvedValue(null);
      (Subscription.create as jest.Mock).mockResolvedValue(mockSub);

      const payload = {
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: mockPaymentId,
              order_id: mockOrderId,
            },
          },
        },
      };

      const result = await PaymentService.handleWebhook('mock_webhook_signature', payload);
      expect(result.processed).toBe(true);
      expect(mockTrans.status).toBe('success');
    });

    it('should handle payment.failed event and update transaction to failed', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockTrans = {
        razorpayOrderId: mockOrderId,
        status: 'pending',
        save: mockSave,
      };

      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);

      const payload = {
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: mockPaymentId,
              order_id: mockOrderId,
            },
          },
        },
      };

      const result = await PaymentService.handleWebhook('mock_webhook_signature', payload);
      expect(result.processed).toBe(true);
      expect(mockTrans.status).toBe('failed');
      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe('upgradeListingTier', () => {
    it('should throw 404 if property not found', async () => {
      (Property.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        PaymentService.upgradeListingTier(validUserId, 'agent', {
          propertyId: validPropertyId,
          tier: 'featured',
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw 403 if user does not own property and is not admin', async () => {
      const fakeProperty = { owner: new Types.ObjectId().toString() };
      (Property.findById as jest.Mock).mockResolvedValue(fakeProperty);

      await expect(
        PaymentService.upgradeListingTier(validUserId, 'agent', {
          propertyId: validPropertyId,
          tier: 'featured',
        })
      ).rejects.toThrow(AppError);
    });

    it('should upgrade property listing tier when user has active subscription', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const fakeProperty = {
        _id: validPropertyId,
        owner: validUserId,
        listingTier: 'standard',
        save: mockSave,
      };
      const fakeSub = { _id: validSubId, status: 'active', plan: 'gold' };

      (Property.findById as jest.Mock).mockResolvedValue(fakeProperty);
      (Subscription.findOne as jest.Mock).mockResolvedValue(fakeSub);

      const result = await PaymentService.upgradeListingTier(validUserId, 'agent', {
        propertyId: validPropertyId,
        tier: 'featured',
      });

      expect(fakeProperty.listingTier).toBe('featured');
      expect(mockSave).toHaveBeenCalled();
      expect(result).toBeDefined();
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
