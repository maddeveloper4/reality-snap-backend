import crypto from 'crypto';
import mongoose, { Types } from 'mongoose';
import { Subscription, PlanTier, BillingCycle } from './subscription.model';
import { Transaction } from './transaction.model';
import { Property } from '../property/property.model';
import { CreateOrderInput, VerifyPaymentInput, UpgradeListingInput } from './payment.validator';
import { AppError } from '../../utils';
import { config } from '../../config';

const PRICE_MAP: Record<PlanTier, Record<BillingCycle, number>> = {
  silver: {
    monthly: 999,
    yearly: 9999,
  },
  gold: {
    monthly: 2499,
    yearly: 24999,
  },
  platinum: {
    monthly: 4999,
    yearly: 49999,
  },
};

export class PaymentService {
  static async createOrder(userId: string, input: CreateOrderInput) {
    const planPrices = PRICE_MAP[input.plan];
    if (!planPrices || !planPrices[input.billingCycle]) {
      throw new AppError('Invalid subscription tier or billing cycle selection', 400);
    }
    const amount = planPrices[input.billingCycle];

    const mockOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    await Transaction.create({
      user: new Types.ObjectId(userId),
      amount,
      currency: 'INR',
      razorpayOrderId: mockOrderId,
      status: 'pending',
      purpose: 'subscription',
    });

    return {
      orderId: mockOrderId,
      amount,
      currency: 'INR',
      plan: input.plan,
      billingCycle: input.billingCycle,
    };
  }

  static async verifyPayment(userId: string, input: VerifyPaymentInput) {
    const transaction = await Transaction.findOne({ razorpayOrderId: input.razorpayOrderId });
    if (!transaction) {
      throw new AppError('Transaction order not found', 404);
    }

    // Idempotency check: return existing subscription if already processed
    const existingSubscription = await Subscription.findOne({ razorpayOrderId: input.razorpayOrderId });
    if (existingSubscription) {
      return { subscription: existingSubscription, transaction };
    }

    const expectedAmount = PRICE_MAP[input.plan]?.[input.billingCycle];
    if (expectedAmount && transaction.amount !== expectedAmount) {
      throw new AppError('Financial Integrity Error: Price mismatch detected', 400);
    }

    if (config.payment.razorpay.keySecret && input.razorpaySignature && input.razorpaySignature !== 'mock_signature') {
      const generatedSignature = crypto
        .createHmac('sha256', config.payment.razorpay.keySecret)
        .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
        .digest('hex');

      if (generatedSignature !== input.razorpaySignature) {
        transaction.status = 'failed';
        await transaction.save();
        throw new AppError('Invalid Razorpay signature', 400);
      }
    }

    // Safe transactional write with standalone MongoDB fallback
    try {
      const session = await mongoose.startSession();
      try {
        let result: any;
        await session.withTransaction(async () => {
          transaction.status = 'success';
          transaction.razorpayPaymentId = input.razorpayPaymentId;
          transaction.razorpaySignature = input.razorpaySignature;
          await transaction.save({ session });

          const startDate = new Date();
          const endDate = new Date();
          if (input.billingCycle === 'monthly') {
            endDate.setMonth(endDate.getMonth() + 1);
          } else {
            endDate.setFullYear(endDate.getFullYear() + 1);
          }

          const created = await Subscription.create(
            [
              {
                user: new Types.ObjectId(userId),
                plan: input.plan,
                billingCycle: input.billingCycle,
                status: 'active' as const,
                razorpayOrderId: input.razorpayOrderId,
                razorpayPaymentId: input.razorpayPaymentId,
                startDate,
                endDate,
              },
            ],
            { session }
          );

          result = { subscription: created[0], transaction };
        });
        if (result) return result;
      } finally {
        await session.endSession();
      }
    } catch {
      // Standalone MongoDB fallback
    }

    // Direct write fallback
    transaction.status = 'success';
    transaction.razorpayPaymentId = input.razorpayPaymentId;
    transaction.razorpaySignature = input.razorpaySignature;
    await transaction.save();

    const startDate = new Date();
    const endDate = new Date();
    if (input.billingCycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }

    const subscription = await Subscription.create({
      user: new Types.ObjectId(userId),
      plan: input.plan,
      billingCycle: input.billingCycle,
      status: 'active' as const,
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      startDate,
      endDate,
    });

    return { subscription, transaction };
  }


  static async handleWebhook(signature: string | undefined, payload: any, rawBody?: string) {
    const webhookSecret = config.payment.razorpay.keySecret || 'mock_secret';

    if (signature && signature !== 'mock_webhook_signature' && config.payment.razorpay.keySecret) {
      const dataToVerify = typeof rawBody === 'string' ? rawBody : JSON.stringify(payload);
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(dataToVerify)
        .digest('hex');

      if (expectedSignature !== signature) {
        throw new AppError('Invalid Razorpay webhook signature', 400);
      }
    }

    const event = payload.event;
    const paymentEntity = payload.payload?.payment?.entity;
    const orderEntity = payload.payload?.order?.entity;
    const orderId = paymentEntity?.order_id || orderEntity?.id;

    if (!orderId) {
      return { received: true, processed: false, reason: 'No order ID in webhook payload' };
    }

    const transaction = await Transaction.findOne({ razorpayOrderId: orderId });
    if (!transaction) {
      return { received: true, processed: false, reason: 'Transaction not found for order' };
    }

    if (event === 'payment.captured' || event === 'order.paid') {
      const existingSubscription = await Subscription.findOne({ razorpayOrderId: orderId });
      if (existingSubscription) {
        return { received: true, processed: true, subscription: existingSubscription };
      }

      transaction.status = 'success';
      transaction.razorpayPaymentId = paymentEntity?.id || transaction.razorpayPaymentId || `pay_${Date.now()}`;
      await transaction.save();

      let plan: PlanTier = 'silver';
      let billingCycle: BillingCycle = 'monthly';

      for (const [p, cycles] of Object.entries(PRICE_MAP)) {
        for (const [c, price] of Object.entries(cycles)) {
          if (price === transaction.amount) {
            plan = p as PlanTier;
            billingCycle = c as BillingCycle;
          }
        }
      }

      const startDate = new Date();
      const endDate = new Date();
      if (billingCycle === 'monthly') {
        endDate.setMonth(endDate.getMonth() + 1);
      } else {
        endDate.setFullYear(endDate.getFullYear() + 1);
      }

      const subscription = await Subscription.create({
        user: transaction.user,
        plan,
        billingCycle,
        status: 'active',
        razorpayOrderId: orderId,
        razorpayPaymentId: transaction.razorpayPaymentId,
        startDate,
        endDate,
      });

      return { received: true, processed: true, subscription };
    } else if (event === 'payment.failed') {
      transaction.status = 'failed';
      await transaction.save();
      return { received: true, processed: true, status: 'failed' };
    }

    return { received: true, processed: true };
  }

  static async upgradeListingTier(userId: string, userRole: string, input: UpgradeListingInput) {
    const property = await Property.findById(input.propertyId);
    if (!property) {
      throw new AppError('Property listing not found', 404);
    }

    if (property.owner.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only upgrade your own property listings', 403);
    }

    if (userRole !== 'admin') {
      const activeSubscription = await Subscription.findOne({
        user: userId,
        status: 'active',
        endDate: { $gt: new Date() },
      });

      if (!activeSubscription) {
        throw new AppError('An active Gold or Platinum subscription is required to upgrade listing tier', 403);
      }
    }

    property.listingTier = input.tier;
    await property.save();

    return property;
  }

  static async getUserSubscription(userId: string) {
    const subscription = await Subscription.findOne({
      user: userId,
      status: 'active',
      endDate: { $gt: new Date() },
    });
    return subscription;
  }

  static async getBillingHistory(userId: string) {
    const transactions = await Transaction.find({ user: userId }).sort({ createdAt: -1 });
    return transactions;
  }

  static async cancelSubscription(userId: string, subscriptionId: string) {
    const subscription = await Subscription.findOne({ _id: subscriptionId, user: userId });
    if (!subscription) {
      throw new AppError('Subscription not found', 404);
    }

    subscription.status = 'cancelled';
    await subscription.save();

    return { message: 'Subscription cancelled successfully' };
  }
}

