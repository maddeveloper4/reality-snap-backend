import { PaymentService } from '../../src/modules/payment/payment.service';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { Property } from '../../src/modules/property/property.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/payment/transaction.model');
jest.mock('../../src/modules/payment/subscription.model');
jest.mock('../../src/modules/property/property.model');

describe('Unit: PaymentService Comprehensive Test Suite', () => {
  const validUserId = new Types.ObjectId().toString();
  const validSubId = new Types.ObjectId().toString();
  const validTransId = new Types.ObjectId().toString();
  const validPropertyId = new Types.ObjectId().toString();
  const mockOrderId = 'order_test_123456';
  const mockPaymentId = 'pay_test_987654';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GST Tax Calculation & Invoicing', () => {
    it('should calculate 18% GST with CGST 9% and SGST 9% for intra-state Telangana', () => {
      const breakdown = PaymentService.calculateGstBreakdown(2499, 'Telangana');

      expect(breakdown.baseAmount).toBeCloseTo(2117.8, 1);
      expect(breakdown.cgst).toBeGreaterThan(0);
      expect(breakdown.sgst).toBeGreaterThan(0);
      expect(breakdown.igst).toBe(0);
      expect(breakdown.sacCode).toBe('998314');
    });

    it('should calculate 18% IGST for inter-state transactions', () => {
      const breakdown = PaymentService.calculateGstBreakdown(2499, 'Karnataka');

      expect(breakdown.igst).toBeGreaterThan(0);
      expect(breakdown.cgst).toBe(0);
      expect(breakdown.sgst).toBe(0);
    });

    it('should generate valid formatted invoice reference', () => {
      const invNum = PaymentService.generateInvoiceNumber();
      expect(invNum).toMatch(/^INV-2026-\d{6}-\d{4}$/);
    });
  });

  describe('Promo Coupons & Discount Engine', () => {
    it('should validate and apply percentage coupon REALITY50', () => {
      const res = PaymentService.validateAndApplyCoupon({
        couponCode: 'REALITY50',
        plan: 'gold',
        billingCycle: 'monthly',
      });

      expect(res.valid).toBe(true);
      expect(res.couponCode).toBe('REALITY50');
      expect(res.discountAmount).toBe(1000); // capped at max 1000
      expect(res.finalAmount).toBe(1499);
    });

    it('should throw error for invalid coupon code', () => {
      expect(() =>
        PaymentService.validateAndApplyCoupon({
          couponCode: 'INVALID_CODE',
          plan: 'gold',
          billingCycle: 'monthly',
        })
      ).toThrow(AppError);
    });
  });

  describe('createOrder', () => {
    it('should create Razorpay transaction order with server-side price map', async () => {
      (Transaction.create as jest.Mock).mockResolvedValue({});

      const result = await PaymentService.createOrder(validUserId, {
        plan: 'gold',
        billingCycle: 'monthly',
        gateway: 'razorpay',
        state: 'Telangana',
      });

      expect(result.amount).toBe(2499);
      expect(result.plan).toBe('gold');
      expect(result.gateway).toBe('razorpay');
      expect(result.keyId).toBeDefined();
      expect(result.id).toBe(result.orderId);
      expect(Transaction.create).toHaveBeenCalled();
    });

    it('should create order with applied coupon discount', async () => {
      (Transaction.create as jest.Mock).mockResolvedValue({});

      const result = await PaymentService.createOrder(validUserId, {
        plan: 'gold',
        billingCycle: 'monthly',
        couponCode: 'REALITY50',
        gateway: 'razorpay',
        state: 'Telangana',
      });

      expect(result.discountAmount).toBe(1000);
      expect(result.amount).toBe(1499);
      expect(result.appliedCoupon).toBe('REALITY50');
      expect(result.id).toBe(result.orderId);
    });

    it('should create Stripe payment intent for international card checkout', async () => {
      (Transaction.create as jest.Mock).mockResolvedValue({});

      const result = await PaymentService.createOrder(validUserId, {
        plan: 'platinum',
        billingCycle: 'yearly',
        gateway: 'stripe',
        state: 'Maharashtra',
      });

      expect(result.gateway).toBe('stripe');
      expect(result.clientSecret).toBeDefined();
      expect(result.paymentIntentId).toBeDefined();
      expect(result.id).toBe(result.paymentIntentId);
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
  });

  describe('verifyStripePayment', () => {
    it('should verify Stripe payment intent and create subscription', async () => {
      const mockTrans = {
        _id: validTransId,
        stripePaymentIntentId: 'pi_test_123',
        status: 'pending',
        save: jest.fn().mockResolvedValue(true),
      };
      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);
      (Subscription.findOne as jest.Mock).mockResolvedValue(null);
      (Subscription.create as jest.Mock).mockResolvedValue({
        _id: validSubId,
        status: 'active',
        plan: 'platinum',
      });

      const result = await PaymentService.verifyStripePayment(validUserId, {
        paymentIntentId: 'pi_test_123',
        plan: 'platinum',
        billingCycle: 'yearly',
      });

      expect(result.subscription.status).toBe('active');
      expect(mockTrans.status).toBe('success');
    });
  });

  describe('renewSubscription', () => {
    it('should extend subscription validity', async () => {
      const mockSub = {
        _id: validSubId,
        user: validUserId,
        status: 'active',
        billingCycle: 'monthly',
        endDate: new Date(Date.now() + 86400000),
        save: jest.fn().mockResolvedValue(true),
      };
      (Subscription.findOne as jest.Mock).mockResolvedValue(mockSub);

      const result = await PaymentService.renewSubscription(validUserId, validSubId);
      expect(result.message).toContain('renewed');
      expect(mockSub.save).toHaveBeenCalled();
    });
  });

  describe('requestRefund', () => {
    it('should record refund request for completed transaction', async () => {
      const mockTrans = {
        _id: validTransId,
        status: 'success',
        save: jest.fn().mockResolvedValue(true),
      };
      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);

      const result = await PaymentService.requestRefund(validTransId, validUserId, 'Accidental duplicate charge');
      expect(result.refundStatus).toBe('requested');
      expect(mockTrans.save).toHaveBeenCalled();
    });
  });

  describe('Listing Promotion & Upgrade Checkout (CRIT-04)', () => {
    it('should create upgrade order with pending transaction without prematurely featuring property', async () => {
      const mockProperty = {
        _id: validPropertyId,
        owner: validUserId,
        isFeatured: false,
        save: jest.fn().mockResolvedValue(true),
      };
      (Property.findOne as jest.Mock).mockResolvedValue(mockProperty);
      (Transaction.create as jest.Mock).mockResolvedValue({});

      const result = await PaymentService.createUpgradeOrder(validUserId, {
        propertyId: validPropertyId,
        tier: 'featured',
      });

      expect(result.amount).toBe(499);
      expect(result.tier).toBe('featured');
      expect(result.orderId).toBeDefined();
      expect(Transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'pending',
          purpose: 'listing_upgrade',
          amount: 499,
        })
      );
      expect(mockProperty.save).not.toHaveBeenCalled();
    });

    it('should verify upgrade payment and activate featured status on property', async () => {
      const mockTrans: any = {
        _id: validTransId,
        user: validUserId,
        razorpayOrderId: mockOrderId,
        status: 'pending',
        save: jest.fn().mockResolvedValue(true),
      };

      const mockProperty = {
        _id: validPropertyId,
        owner: validUserId,
        isFeatured: false,
        save: jest.fn().mockResolvedValue(true),
      };

      (Transaction.findOne as jest.Mock).mockResolvedValue(mockTrans);
      (Property.findOne as jest.Mock).mockResolvedValue(mockProperty);

      const result = await PaymentService.verifyUpgradePayment(validUserId, {
        propertyId: validPropertyId,
        razorpayOrderId: mockOrderId,
        razorpayPaymentId: mockPaymentId,
        razorpaySignature: 'mock_valid_sig',
        tier: 'featured',
      });

      expect(result.isFeatured).toBe(true);
      expect(mockTrans.status).toBe('success');
      expect(mockTrans.razorpayPaymentId).toBe(mockPaymentId);
      expect(mockTrans.save).toHaveBeenCalled();
      expect(mockProperty.isFeatured).toBe(true);
      expect(mockProperty.save).toHaveBeenCalled();
    });

    it('should throw 404 when creating upgrade order for non-existent or unowned property', async () => {
      (Property.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        PaymentService.createUpgradeOrder(validUserId, {
          propertyId: validPropertyId,
          tier: 'featured',
        })
      ).rejects.toThrow(new AppError('Property not found or unauthorized to promote', 404));
    });

    it('should throw 404 when verifying payment for non-existent upgrade order', async () => {
      (Transaction.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        PaymentService.verifyUpgradePayment(validUserId, {
          propertyId: validPropertyId,
          razorpayOrderId: 'non_existent_order',
          razorpayPaymentId: mockPaymentId,
          razorpaySignature: 'mock_valid_sig',
          tier: 'featured',
        })
      ).rejects.toThrow(new AppError('Listing upgrade transaction not found', 404));
    });
  });
});

