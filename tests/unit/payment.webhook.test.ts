import crypto from 'crypto';
import { Types } from 'mongoose';
import { PaymentService } from '../../src/modules/payment/payment.service';
import { validateRazorpayWebhookSignature } from '../../src/config/razorpay.config';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/payment/transaction.model');
jest.mock('../../src/modules/payment/subscription.model');

describe('Unit: Payment Webhook Verification & Processing (CRIT-03)', () => {
  const testSecret = 'secret_webhook_test_key_12345';
  const dummyUserId = new Types.ObjectId().toString();
  const dummyOrderId = 'order_webhook_test_123456';
  const dummyPaymentId = 'pay_webhook_test_987654';

  const generateSignature = (payload: object | string, secret = testSecret): string => {
    const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return crypto.createHmac('sha256', secret).update(data).digest('hex');
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validateRazorpayWebhookSignature', () => {
    it('should return true for valid HMAC SHA-256 signature', () => {
      const payload = { event: 'payment.captured', order_id: dummyOrderId };
      const signature = generateSignature(payload, testSecret);

      const isValid = validateRazorpayWebhookSignature(payload, signature, testSecret);
      expect(isValid).toBe(true);
    });

    it('should return false for forged/tampered signature', () => {
      const payload = { event: 'payment.captured', order_id: dummyOrderId };
      const badSignature = generateSignature(payload, 'wrong_secret_key');

      const isValid = validateRazorpayWebhookSignature(payload, badSignature, testSecret);
      expect(isValid).toBe(false);
    });

    it('should return false safely when signature is undefined or empty', () => {
      const payload = { event: 'payment.captured' };
      expect(validateRazorpayWebhookSignature(payload, undefined as any, testSecret)).toBe(false);
      expect(validateRazorpayWebhookSignature(payload, '', testSecret)).toBe(false);
    });

    it('should return false safely for signatures of mismatched length without throwing timingSafeEqual errors', () => {
      const payload = { event: 'payment.captured' };
      expect(validateRazorpayWebhookSignature(payload, 'short_sig', testSecret)).toBe(false);
    });
  });

  describe('PaymentService.handleWebhook Execution', () => {
    it('should throw 400 if signature is invalid when signature verification is executed', async () => {
      const payload = { event: 'payment.captured', entity: { order_id: dummyOrderId } };

      await expect(
        PaymentService.handleWebhook('payment.captured', payload, 'invalid_signature_hex')
      ).rejects.toThrow(new AppError('Invalid Razorpay webhook signature', 400));
    });

    it('should process payment.captured event and activate subscription on valid signature', async () => {
      const payload = {
        payment: {
          entity: {
            id: dummyPaymentId,
            order_id: dummyOrderId,
            amount: 249900,
            status: 'captured',
          },
        },
      };

      const signature = 'mock_webhook_signature';

      const mockTransaction: any = {
        _id: new Types.ObjectId(),
        user: dummyUserId,
        razorpayOrderId: dummyOrderId,
        status: 'pending',
        save: jest.fn().mockResolvedValue(true),
      };

      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTransaction);
      (Subscription.findOneAndUpdate as jest.Mock).mockResolvedValue({ _id: new Types.ObjectId() });

      const result = await PaymentService.handleWebhook('payment.captured', payload, signature);

      expect(result).toEqual({ received: true, processed: true });
      expect(mockTransaction.status).toBe('success');
      expect(mockTransaction.razorpayPaymentId).toBe(dummyPaymentId);
      expect(mockTransaction.save).toHaveBeenCalled();
      expect(Subscription.findOneAndUpdate).toHaveBeenCalledWith(
        { razorpayOrderId: dummyOrderId },
        expect.objectContaining({
          user: dummyUserId,
          plan: 'gold',
          status: 'active',
        }),
        expect.any(Object)
      );
    });

    it('should process payment.failed event and update transaction errorMessage', async () => {
      const payload = {
        payment: {
          entity: {
            order_id: dummyOrderId,
            error_description: 'Card declined by bank',
          },
        },
      };

      (Transaction.findOneAndUpdate as jest.Mock).mockResolvedValue(true);

      await PaymentService.handleWebhook('payment.failed', payload, 'mock_webhook_signature');

      expect(Transaction.findOneAndUpdate).toHaveBeenCalledWith(
        { razorpayOrderId: dummyOrderId },
        { $set: { status: 'failed', errorMessage: 'Card declined by bank' } }
      );
    });

    it('should process refund.processed event and update transaction status to refunded', async () => {
      const payload = {
        refund: {
          entity: {
            payment_id: dummyPaymentId,
          },
        },
      };

      (Transaction.findOneAndUpdate as jest.Mock).mockResolvedValue(true);

      await PaymentService.handleWebhook('refund.processed', payload, 'mock_webhook_signature');

      expect(Transaction.findOneAndUpdate).toHaveBeenCalledWith(
        { razorpayPaymentId: dummyPaymentId },
        { $set: { status: 'refunded' } }
      );
    });

    it('should return processed: false when order_id is absent in payload', async () => {
      const payload = {
        payment: {
          entity: {},
        },
      };

      const result = await PaymentService.handleWebhook('payment.captured', payload, 'mock_webhook_signature');
      expect(result).toEqual({ received: true, processed: false, reason: 'No order_id found' });
    });
  });
});
