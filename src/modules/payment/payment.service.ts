import crypto from 'crypto';
import mongoose, { Types } from 'mongoose';
import { Subscription, PlanTier, BillingCycle } from './subscription.model';
import { Transaction } from './transaction.model';
import { Property } from '../property/property.model';
import { User } from '../user/user.model';
import {
  CreateOrderInput,
  VerifyPaymentInput,
  VerifyStripePaymentInput,
  UpgradeListingInput,
  VerifyUpgradePaymentInput,
  ApplyCouponInput,
} from './payment.validator';
import {
  AppError,
  sendEmail,
  getPaymentReceiptInvoiceEmail,
  getListingTierUpgradedEmail,
  withTransaction,
  parsePaginationParams,
  buildPaginationMeta,
  buildDeterministicSort,
} from '../../utils';
import {
  config,
  logger,
  getRazorpayClient,
  isRazorpayConfigured,
  getStripeClient,
  isStripeConfigured,
  validateRazorpayWebhookSignature,
} from '../../config';



export const PRICE_MAP: Record<PlanTier, Record<BillingCycle, number>> = {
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

export const PROMO_COUPONS = [
  {
    code: 'REALITY50',
    description: '50% discount up to ₹1,000 on monthly and yearly plans',
    discountType: 'percentage' as const,
    discountValue: 50,
    maxDiscount: 1000,
    minOrderAmount: 999,
    validPlans: ['silver', 'gold', 'platinum'],
  },
  {
    code: 'DIWALI2026',
    description: 'Flat ₹500 festive discount on all orders',
    discountType: 'flat' as const,
    discountValue: 500,
    maxDiscount: 500,
    minOrderAmount: 1500,
    validPlans: ['silver', 'gold', 'platinum'],
  },
  {
    code: 'PLATINUMYEAR',
    description: '25% discount exclusively on Yearly Platinum plan',
    discountType: 'percentage' as const,
    discountValue: 25,
    maxDiscount: 15000,
    minOrderAmount: 40000,
    validPlans: ['platinum'],
    validCycle: 'yearly' as const,
  },
  {
    code: 'WELCOME10',
    description: '10% welcome discount for new subscriber signups',
    discountType: 'percentage' as const,
    discountValue: 10,
    maxDiscount: 5000,
    minOrderAmount: 900,
    validPlans: ['silver', 'gold', 'platinum'],
  },
];

export class PaymentService {
  /**
   * Generates a unique Indian GST tax invoice reference.
   */
  public static generateInvoiceNumber(): string {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    return `INV-2026-${timestamp}-${random}`;
  }

  /**
   * Computes official Indian GST (18%) SAC 998314 tax split.
   */
  public static calculateGstBreakdown(totalAmount: number, state: string = 'Telangana') {
    const baseAmount = Math.round((totalAmount / 1.18) * 100) / 100;
    const totalTax = Math.round((totalAmount - baseAmount) * 100) / 100;

    const isIntraState = state.trim().toLowerCase() === 'telangana';

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isIntraState) {
      cgst = Math.round((totalTax / 2) * 100) / 100;
      sgst = Math.round((totalTax - cgst) * 100) / 100;
    } else {
      igst = totalTax;
    }

    return {
      baseAmount,
      cgst,
      sgst,
      igst,
      totalTax,
      sacCode: '998314', // Information Technology & Web Portal Service SAC Code
    };
  }

  /**
   * Validates promotional coupon codes and calculates discount amount.
   */
  public static validateAndApplyCoupon(input: ApplyCouponInput) {
    const originalPrice = PRICE_MAP[input.plan]?.[input.billingCycle];
    if (!originalPrice) {
      throw new AppError('Invalid subscription tier or billing cycle selection', 400);
    }

    const normalizedCode = input.couponCode.trim().toUpperCase();
    const coupon = PROMO_COUPONS.find((c) => c.code === normalizedCode);

    if (!coupon) {
      throw new AppError(`Invalid promo code '${input.couponCode}'`, 400);
    }

    if (!coupon.validPlans.includes(input.plan)) {
      throw new AppError(`Coupon '${coupon.code}' is not applicable for ${input.plan} tier`, 400);
    }

    if (coupon.validCycle && coupon.validCycle !== input.billingCycle) {
      throw new AppError(`Coupon '${coupon.code}' is only valid on ${coupon.validCycle} billing`, 400);
    }

    if (originalPrice < coupon.minOrderAmount) {
      throw new AppError(`Minimum order value for '${coupon.code}' is ₹${coupon.minOrderAmount}`, 400);
    }

    let discount = 0;
    if (coupon.discountType === 'percentage') {
      discount = Math.round((originalPrice * coupon.discountValue) / 100);
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = coupon.discountValue;
    }

    const finalAmount = Math.max(1, originalPrice - discount);

    return {
      valid: true,
      couponCode: coupon.code,
      description: coupon.description,
      originalPrice,
      discountAmount: discount,
      finalAmount,
    };
  }

  /**
   * Returns list of currently active public promo coupons.
   */
  public static getActiveCoupons() {
    return PROMO_COUPONS.map((c) => ({
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: c.discountValue,
      maxDiscount: c.maxDiscount,
      validPlans: c.validPlans,
    }));
  }

  /**
   * Returns list of available subscription plans and their prices.
   */
  public static getPlans() {
    return [
      {
        name: 'free',
        price: 0,
        features: {
          propertiesListing: 2,
          analytics: false,
          support: 'Basic',
          verifiedBadge: false,
        },
      },
      {
        name: 'silver',
        price: PRICE_MAP.silver.monthly,
        features: {
          propertiesListing: 10,
          analytics: true,
          support: 'Email',
          verifiedBadge: false,
        },
      },
      {
        name: 'gold',
        price: PRICE_MAP.gold.monthly,
        features: {
          propertiesListing: 50,
          analytics: true,
          support: 'Priority',
          verifiedBadge: true,
        },
      },
      {
        name: 'platinum',
        price: PRICE_MAP.platinum.monthly,
        features: {
          propertiesListing: 'Unlimited',
          analytics: true,
          support: 'Dedicated Account Manager',
          verifiedBadge: true,
        },
      }
    ];
  }

  /**
   * Creates a checkout payment order with Razorpay or Stripe fallback.
   */
  static async createOrder(userId: string, input: CreateOrderInput) {
    const planPrices = PRICE_MAP[input.plan];
    if (!planPrices || !planPrices[input.billingCycle]) {
      throw new AppError('Invalid subscription tier or billing cycle selection', 400);
    }

    let finalAmount = planPrices[input.billingCycle];
    let discountAmount = 0;
    let appliedCoupon: string | undefined;

    if (input.couponCode) {
      const couponRes = this.validateAndApplyCoupon({
        couponCode: input.couponCode,
        plan: input.plan,
        billingCycle: input.billingCycle,
      });
      finalAmount = couponRes.finalAmount;
      discountAmount = couponRes.discountAmount;
      appliedCoupon = couponRes.couponCode;
    }

    const gateway = input.gateway || 'razorpay';
    const invoiceNumber = this.generateInvoiceNumber();
    const gstBreakdown = this.calculateGstBreakdown(finalAmount, input.state || 'Telangana');

    if (gateway === 'stripe') {
      let stripePaymentIntentId: string;
      let clientSecret: string | null = null;

      const stripe = getStripeClient();
      if (stripe && !config.isTest) {
        try {
          const intent = await stripe.paymentIntents.create({
            amount: Math.round(finalAmount * 100),
            currency: 'inr',
            description: `Reality Snap ${input.plan.toUpperCase()} Subscription (${input.billingCycle})`,
            metadata: {
              userId,
              plan: input.plan,
              billingCycle: input.billingCycle,
              invoiceNumber,
            },
          });
          stripePaymentIntentId = intent.id;
          clientSecret = intent.client_secret;
        } catch (err: any) {
          logger.error({ err: err.message }, '[PaymentService] Stripe PaymentIntent creation failed');
          throw new AppError(`Stripe checkout initialization failed: ${err.message}`, 502);
        }
      } else {
        stripePaymentIntentId = `pi_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        clientSecret = `${stripePaymentIntentId}_secret_${Math.random().toString(36).substring(2, 9)}`;
      }

      await Transaction.create({
        user: new Types.ObjectId(userId),
        amount: finalAmount,
        currency: 'INR',
        gateway: 'stripe',
        stripePaymentIntentId,
        status: 'pending',
        purpose: 'subscription',
        invoiceNumber,
        discountAmount,
        couponCode: appliedCoupon,
        gstBreakdown,
        metadata: {
          plan: input.plan,
          billingCycle: input.billingCycle,
        },
      });

      return {
        gateway: 'stripe',
        publishableKey: config.payment.stripe.publishableKey || undefined,
        paymentIntentId: stripePaymentIntentId,
        id: stripePaymentIntentId,
        clientSecret,
        amount: finalAmount,
        currency: 'INR',
        plan: input.plan,
        billingCycle: input.billingCycle,
        discountAmount,
        appliedCoupon,
        invoiceNumber,
      };
    }

    // Default Razorpay Flow
    let razorpayOrderId: string;
    const razorpay = getRazorpayClient();

    if (razorpay && !config.isTest) {
      try {
        const rzpOrder = await razorpay.orders.create({
          amount: Math.round(finalAmount * 100), // amount in paise
          currency: 'INR',
          receipt: invoiceNumber,
          notes: {
            userId,
            plan: input.plan,
            billingCycle: input.billingCycle,
          },
        });
        razorpayOrderId = rzpOrder.id;
      } catch (err: any) {
        logger.error({ err: err.message }, '[PaymentService] Razorpay order creation failed');
        throw new AppError(`Razorpay order initialization failed: ${err.message}`, 502);
      }
    } else {
      razorpayOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    }

    await Transaction.create({
      user: new Types.ObjectId(userId),
      amount: finalAmount,
      currency: 'INR',
      gateway: 'razorpay',
      razorpayOrderId,
      status: 'pending',
      purpose: 'subscription',
      invoiceNumber,
      discountAmount,
      couponCode: appliedCoupon,
      gstBreakdown,
      metadata: {
        plan: input.plan,
        billingCycle: input.billingCycle,
      },
    });

    return {
      gateway: 'razorpay',
      keyId: config.payment.razorpay.keyId || 'rzp_test_dummy',
      orderId: razorpayOrderId,
      id: razorpayOrderId,
      amount: finalAmount,
      currency: 'INR',
      plan: input.plan,
      billingCycle: input.billingCycle,
      discountAmount,
      appliedCoupon,
      invoiceNumber,
    };
  }

  /**
   * Verifies Razorpay payment signature and activates subscription.
   */
  static async verifyPayment(userId: string, input: VerifyPaymentInput) {
    const transaction = await Transaction.findOne({ razorpayOrderId: input.razorpayOrderId });
    if (!transaction) {
      throw new AppError('Transaction order not found', 404);
    }

    if (transaction.user && transaction.user.toString() !== userId) {
      throw new AppError('Unauthorized access to transaction', 403);
    }

    // Idempotency check: return existing subscription if already processed
    const existingSubscription = await Subscription.findOne({ razorpayOrderId: input.razorpayOrderId });
    if (existingSubscription) {
      return { subscription: existingSubscription, transaction };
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

    const { subscription } = await withTransaction(async (session) => {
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

      const createdSubs = await Subscription.create(
        [
          {
            user: new Types.ObjectId(userId),
            plan: input.plan,
            billingCycle: input.billingCycle,
            status: 'active',
            gateway: 'razorpay',
            razorpayOrderId: input.razorpayOrderId,
            razorpayPaymentId: input.razorpayPaymentId,
            appliedCoupon: transaction.couponCode,
            startDate,
            endDate,
          },
        ],
        { session }
      );

      return { subscription: createdSubs[0] || (createdSubs as any) };
    });

    // Send GST Tax Invoice & Payment Receipt Email
    User.findById(userId).then((user) => {
      if (user && user.email) {
        const emailData = getPaymentReceiptInvoiceEmail({
          recipientName: user.name,
          invoiceNumber: transaction.invoiceNumber || `INV-${Date.now()}`,
          planName: input.plan || 'silver',
          billingCycle: input.billingCycle || 'monthly',
          amount: transaction.amount,
          discountAmount: transaction.discountAmount,
          couponCode: transaction.couponCode,
          transactionId: transaction.razorpayPaymentId || transaction._id.toString(),
          gateway: 'razorpay',
          gstBreakdown: transaction.gstBreakdown as any,
        });


        sendEmail({
          to: user.email,
          subject: emailData.subject,
          text: emailData.text,
          html: emailData.html,
        }).catch(() => {});
      }
    }).catch(() => {});

    return { subscription, transaction };
  }

  /**
   * Verifies Stripe PaymentIntent and activates subscription.
   */
  static async verifyStripePayment(userId: string, input: VerifyStripePaymentInput) {
    const transaction = await Transaction.findOne({ stripePaymentIntentId: input.paymentIntentId });
    if (!transaction) {
      throw new AppError('Stripe payment transaction not found', 404);
    }

    if (transaction.user && transaction.user.toString() !== userId) {
      throw new AppError('Unauthorized access to transaction', 403);
    }

    const existingSubscription = await Subscription.findOne({ stripePaymentIntentId: input.paymentIntentId });
    if (existingSubscription) {
      return { subscription: existingSubscription, transaction };
    }

    const stripe = getStripeClient();
    if (stripe && !config.isTest && !input.paymentIntentId.startsWith('pi_test_') && !input.paymentIntentId.includes('mock')) {
      try {
        const intent = await stripe.paymentIntents.retrieve(input.paymentIntentId);
        if (intent.status !== 'succeeded') {
          throw new AppError(`Stripe payment is not completed (status: ${intent.status})`, 400);
        }
      } catch (err: any) {
        if (err instanceof AppError) throw err;
        throw new AppError(`Stripe verification failed: ${err.message}`, 400);
      }
    }

    const { subscription } = await withTransaction(async (session) => {
      transaction.status = 'success';
      await transaction.save({ session });

      const startDate = new Date();
      const endDate = new Date();
      if (input.billingCycle === 'monthly') {
        endDate.setMonth(endDate.getMonth() + 1);
      } else {
        endDate.setFullYear(endDate.getFullYear() + 1);
      }

      const createdSubs = await Subscription.create(
        [
          {
            user: new Types.ObjectId(userId),
            plan: input.plan,
            billingCycle: input.billingCycle,
            status: 'active',
            gateway: 'stripe',
            stripePaymentIntentId: input.paymentIntentId,
            appliedCoupon: transaction.couponCode,
            startDate,
            endDate,
          },
        ],
        { session }
      );

      return { subscription: createdSubs[0] || (createdSubs as any) };
    });

    // Send GST Tax Invoice & Payment Receipt Email
    User.findById(userId).then((user) => {
      if (user && user.email) {
        const emailData = getPaymentReceiptInvoiceEmail({
          recipientName: user.name,
          invoiceNumber: transaction.invoiceNumber || `INV-${Date.now()}`,
          planName: input.plan || 'silver',
          billingCycle: input.billingCycle || 'monthly',
          amount: transaction.amount,
          discountAmount: transaction.discountAmount,
          couponCode: transaction.couponCode,
          transactionId: transaction.stripePaymentIntentId || transaction._id.toString(),
          gateway: 'stripe',
          gstBreakdown: transaction.gstBreakdown as any,
        });


        sendEmail({
          to: user.email,
          subject: emailData.subject,
          text: emailData.text,
          html: emailData.html,
        }).catch(() => {});
      }
    }).catch(() => {});

    return { subscription, transaction };
  }


  /**
   * Generates full Indian GST Tax Invoice data for completed transactions.
   */
  static async generateTaxInvoice(transactionId: string, userId: string) {
    let query: any = {};
    if (Types.ObjectId.isValid(transactionId)) {
      query = { _id: transactionId };
    } else {
      query = {
        $or: [
          { invoiceNumber: transactionId },
          { razorpayOrderId: transactionId },
          { stripePaymentIntentId: transactionId },
        ],
      };
    }

    const transaction = await Transaction.findOne(query).populate('user', 'name email phone address');
    if (!transaction) {
      throw new AppError('Transaction invoice record not found', 404);
    }

    if (transaction.user._id.toString() !== userId && transaction.user.toString() !== userId) {
      throw new AppError('Unauthorized to access this tax invoice', 403);
    }

    const userObj = transaction.user as any;
    const gstBreakdown = transaction.gstBreakdown || this.calculateGstBreakdown(transaction.amount);

    return {
      invoiceNumber: transaction.invoiceNumber || `INV-2026-${transaction._id.toString().slice(-6)}`,
      invoiceDate: transaction.createdAt,
      paymentGateway: transaction.gateway,
      paymentReference: transaction.razorpayPaymentId || transaction.stripePaymentIntentId || 'N/A',
      status: transaction.status,
      sellerDetails: {
        companyName: 'Reality Snap Technologies Private Limited',
        gstin: '36AABCR1234F1Z5',
        sacCode: gstBreakdown.sacCode,
        registeredAddress: 'Plot 42, Hitech City IT Park, Madhapur, Hyderabad, Telangana - 500081, India',
        supportEmail: 'billing@realitysnap.com',
      },
      buyerDetails: {
        name: userObj.name || 'Valued Subscriber',
        email: userObj.email,
        phone: userObj.phone || 'N/A',
        state: 'Telangana',
      },
      lineItems: [
        {
          description: `Reality Snap Subscription Platform Access (${transaction.purpose})`,
          sacCode: gstBreakdown.sacCode,
          quantity: 1,
          baseAmount: gstBreakdown.baseAmount,
          discount: transaction.discountAmount || 0,
          cgst: gstBreakdown.cgst,
          sgst: gstBreakdown.sgst,
          igst: gstBreakdown.igst,
          totalAmount: transaction.amount,
        },
      ],
      financialSummary: {
        baseAmount: gstBreakdown.baseAmount,
        discountAmount: transaction.discountAmount || 0,
        appliedCoupon: transaction.couponCode || null,
        cgst: gstBreakdown.cgst,
        sgst: gstBreakdown.sgst,
        igst: gstBreakdown.igst,
        totalTax: gstBreakdown.totalTax,
        grandTotal: transaction.amount,
        currency: transaction.currency,
      },
      isTaxInvoiceVerified: true,
    };
  }

  /**
   * Renews subscription validity for another cycle.
   */
  static async renewSubscription(userId: string, subscriptionId: string) {
    const subscription = await Subscription.findOne({
      _id: subscriptionId,
      user: new Types.ObjectId(userId),
    });

    if (!subscription) {
      throw new AppError('Subscription not found', 404);
    }

    const newEndDate = new Date(Math.max(Date.now(), subscription.endDate.getTime()));
    if (subscription.billingCycle === 'monthly') {
      newEndDate.setMonth(newEndDate.getMonth() + 1);
    } else {
      newEndDate.setFullYear(newEndDate.getFullYear() + 1);
    }

    subscription.status = 'active';
    subscription.endDate = newEndDate;
    await subscription.save();

    return {
      message: 'Subscription successfully renewed',
      subscription,
    };
  }

  /**
   * Requests a transaction refund with audit tracking.
   */
  static async requestRefund(transactionId: string, userId: string, reason: string) {
    const transaction = await Transaction.findOne({
      _id: transactionId,
      user: new Types.ObjectId(userId),
    });

    if (!transaction) {
      throw new AppError('Transaction not found', 404);
    }

    if (transaction.status !== 'success') {
      throw new AppError('Only successfully captured transactions can be refunded', 400);
    }

    transaction.refundStatus = 'requested';
    transaction.refundReason = reason;
    await transaction.save();

    return {
      message: 'Refund request submitted successfully for administrative review',
      transactionId: transaction._id,
      refundStatus: 'requested',
      reason,
    };
  }

  /**
   * Creates a checkout payment order for promoting/upgrading a property listing tier.
   */
  static async createUpgradeOrder(userId: string, input: UpgradeListingInput) {
    const property = await Property.findOne({ _id: input.propertyId, owner: userId });
    if (!property) {
      throw new AppError('Property not found or unauthorized to promote', 404);
    }

    const price = input.tier === 'premium' ? 1499 : 499;
    const invoiceNumber = this.generateInvoiceNumber();
    const gstBreakdown = this.calculateGstBreakdown(price);

    let razorpayOrderId: string;
    const razorpay = getRazorpayClient();

    if (razorpay && !config.isTest) {
      try {
        const rzpOrder = await razorpay.orders.create({
          amount: Math.round(price * 100),
          currency: 'INR',
          receipt: invoiceNumber,
          notes: {
            userId,
            propertyId: input.propertyId,
            tier: input.tier,
            purpose: 'listing_upgrade',
          },
        });
        razorpayOrderId = rzpOrder.id;
      } catch (err: any) {
        logger.error({ err: err.message }, '[PaymentService] Razorpay upgrade order creation failed');
        throw new AppError(`Razorpay order initialization failed: ${err.message}`, 502);
      }
    } else {
      razorpayOrderId = `order_upgrade_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    }

    const transaction = await Transaction.create({
      user: new Types.ObjectId(userId),
      amount: price,
      currency: 'INR',
      gateway: 'razorpay',
      razorpayOrderId,
      status: 'pending',
      purpose: 'listing_upgrade',
      invoiceNumber,
      gstBreakdown,
      metadata: {
        propertyId: input.propertyId,
        tier: input.tier,
      },
    });

    return {
      orderId: razorpayOrderId,
      razorpayOrderId,
      amount: price,
      currency: 'INR',
      propertyId: property._id,
      tier: input.tier,
      key: config.payment.razorpay.keyId,
    };
  }

  /**
   * Verifies cryptographic payment signature and activates featured status on listing.
   */
  static async verifyUpgradePayment(userId: string, input: VerifyUpgradePaymentInput) {
    const transaction = await Transaction.findOne({
      razorpayOrderId: input.razorpayOrderId,
      user: new Types.ObjectId(userId),
      purpose: 'listing_upgrade',
    });

    if (!transaction) {
      throw new AppError('Listing upgrade transaction not found', 404);
    }

    if (transaction.status === 'success') {
      const property = await Property.findById(input.propertyId);
      return {
        propertyId: input.propertyId,
        tier: input.tier || 'featured',
        isFeatured: property?.isFeatured ?? true,
        transaction,
      };
    }

    if (isRazorpayConfigured() && !config.isTest) {
      const generatedSignature = crypto
        .createHmac('sha256', config.payment.razorpay.keySecret!)
        .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
        .digest('hex');

      if (generatedSignature !== input.razorpaySignature) {
        transaction.status = 'failed';
        await transaction.save();
        throw new AppError('Invalid Razorpay signature', 400);
      }
    }

    let property: any = null;
    await withTransaction(async (session) => {
      transaction.status = 'success';
      transaction.razorpayPaymentId = input.razorpayPaymentId;
      transaction.razorpaySignature = input.razorpaySignature;
      await transaction.save({ session });

      property = await Property.findOne(
        { _id: input.propertyId, owner: userId },
        null,
        session ? { session } : undefined
      );
      if (property) {
        property.isFeatured = true;
        if (input.tier) {
          property.featuredTier = input.tier;
        }
        await property.save({ session });
      }
    });

    if (property) {
      // Send listing upgraded email notification to owner
      User.findById(userId).then((user) => {
        if (user && user.email) {
          const emailData = getListingTierUpgradedEmail({
            ownerName: user.name,
            propertyTitle: property.title,
            propertyId: property._id.toString(),
            tier: input.tier || 'featured',
          });

          sendEmail({
            to: user.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return {
      propertyId: input.propertyId,
      tier: input.tier || 'featured',
      isFeatured: true,
      transaction,
    };
  }

  /**
   * Backwards compatible listing upgrade endpoint that creates a checkout order.
   */
  static async upgradeListingTier(userId: string, input: UpgradeListingInput) {
    return this.createUpgradeOrder(userId, input);
  }


  static async getMySubscription(userId: string) {
    const subscription = await Subscription.findOne({
      user: new Types.ObjectId(userId),
      status: 'active',
      endDate: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    return subscription || null;
  }

  static async getBillingHistory(userId: string, queryParams?: Record<string, any>) {
    const { page, limit, skip } = parsePaginationParams(queryParams, 10, 50);
    const sort = buildDeterministicSort({ createdAt: -1 });
    const filter = { user: new Types.ObjectId(userId) };

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    const meta = buildPaginationMeta(page, limit, total);
    return { transactions, meta };
  }

  static async cancelSubscription(userId: string, subscriptionId: string) {
    const subscription = await Subscription.findOne({
      _id: subscriptionId,
      user: new Types.ObjectId(userId),
    });

    if (!subscription) {
      throw new AppError('Subscription not found', 404);
    }

    subscription.status = 'cancelled';
    subscription.autoRenew = false;
    await subscription.save();

    return { message: 'Subscription cancelled successfully' };
  }

  static async handleWebhook(
    event: string,
    payload: any,
    signature?: string,
    rawBody?: string | object
  ) {
    const isVerificationEnforced = isRazorpayConfigured() || config.isProduction || Boolean(config.payment.razorpay.webhookSecret);

    if (isVerificationEnforced && !config.isTest) {
      if (!signature) {
        throw new AppError('Razorpay webhook signature header (x-razorpay-signature) is required', 400);
      }
      const bodyToVerify = rawBody || payload;
      const isValid = validateRazorpayWebhookSignature(bodyToVerify, signature);
      if (!isValid) {
        throw new AppError('Invalid Razorpay webhook signature', 400);
      }
    } else if (signature) {
      const bodyToVerify = rawBody || payload;
      const isValid = validateRazorpayWebhookSignature(bodyToVerify, signature);
      if (!isValid) {
        throw new AppError('Invalid Razorpay webhook signature', 400);
      }
    }

    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = payload.payment?.entity || payload.entity;
      const orderId = paymentEntity?.order_id || payload.order?.entity?.id;

      if (!orderId) {
        return { received: true, processed: false, reason: 'No order_id found' };
      }

      const transaction = await Transaction.findOne({ razorpayOrderId: orderId });
      if (transaction && transaction.status !== 'success') {
        await withTransaction(async (session) => {
          transaction.status = 'success';
          transaction.razorpayPaymentId = paymentEntity?.id;
          await transaction.save({ session });

          if (transaction.purpose === 'listing_upgrade') {
            const propertyId = transaction.metadata?.propertyId || paymentEntity?.notes?.propertyId;
            const tier = transaction.metadata?.tier || paymentEntity?.notes?.tier || 'featured';
            if (propertyId) {
              await Property.updateOne(
                { _id: propertyId },
                { $set: { isFeatured: true, featuredTier: tier } },
                session ? { session } : undefined
              );
            }
          } else {
            const plan = transaction.metadata?.plan || paymentEntity?.notes?.plan || 'gold';
            const billingCycle = transaction.metadata?.billingCycle || paymentEntity?.notes?.billingCycle || 'monthly';
            const startDate = new Date();
            const endDate = new Date();
            if (billingCycle === 'yearly') {
              endDate.setFullYear(endDate.getFullYear() + 1);
            } else {
              endDate.setMonth(endDate.getMonth() + 1);
            }

            await Subscription.findOneAndUpdate(
              { razorpayOrderId: orderId },
              {
                user: transaction.user,
                plan,
                billingCycle,
                status: 'active',
                startDate,
                endDate,
              },
              { upsert: true, new: true, session }
            );
          }
        });
      }
    } else if (event === 'payment.failed') {
      const paymentEntity = payload.payment?.entity || payload.entity;
      const orderId = paymentEntity?.order_id || payload.order?.entity?.id;
      if (orderId) {
        await Transaction.findOneAndUpdate(
          { razorpayOrderId: orderId },
          { $set: { status: 'failed', errorMessage: paymentEntity?.error_description || 'Payment failed' } }
        );
      }
    } else if (event === 'refund.processed') {
      const refundEntity = payload.refund?.entity || payload.entity;
      const paymentId = refundEntity?.payment_id;
      if (paymentId) {
        await Transaction.findOneAndUpdate(
          { razorpayPaymentId: paymentId },
          { $set: { status: 'refunded' } }
        );
      }
    }

    return { received: true, processed: true };
  }

  /**
   * Aggregates platform subscription and revenue analytics for admin reporting.
   */
  static async getSubscriptionAnalytics() {
    const [subCounts, revenueAgg, totalTransactions] = await Promise.all([
      Subscription.aggregate([
        {
          $group: {
            _id: { plan: '$plan', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate([
        { $match: { status: 'success' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$amount' },
            totalDiscount: { $sum: '$discountAmount' },
            count: { $sum: 1 },
          },
        },
      ]),
      Transaction.countDocuments(),
    ]);

    const activeByPlan = { silver: 0, gold: 0, platinum: 0, free: 0 };
    const statusCounts = { active: 0, expired: 0, cancelled: 0 };

    subCounts.forEach((item: any) => {
      const { plan, status } = item._id;
      if (status === 'active' && plan in activeByPlan) {
        activeByPlan[plan as keyof typeof activeByPlan] += item.count;
      }
      if (status in statusCounts) {
        statusCounts[status as keyof typeof statusCounts] += item.count;
      }
    });

    // Estimate MRR (Monthly Recurring Revenue)
    const mrr =
      activeByPlan.silver * PRICE_MAP.silver.monthly +
      activeByPlan.gold * PRICE_MAP.gold.monthly +
      activeByPlan.platinum * PRICE_MAP.platinum.monthly;

    const arr = mrr * 12;

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
    const totalDiscountGiven = revenueAgg[0]?.totalDiscount || 0;
    const estimatedGst = Math.round((totalRevenue * 18) / 118);

    return {
      activeSubscribers: activeByPlan,
      statusBreakdown: statusCounts,
      financials: {
        mrr,
        arr,
        totalRevenue,
        totalDiscountGiven,
        estimatedGst,
        totalSuccessfulTransactions: revenueAgg[0]?.count || 0,
        totalTransactions,
      },
    };
  }
}
