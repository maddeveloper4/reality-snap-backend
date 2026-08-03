const { createRazorpayOrder, verifyRazorpayPayment, refundPayment } = require('../services/paymentService');
const Subscription = require('../models/Subscription');

exports.createOrder = async (req, res, next) => {
  try {
    const { amount, plan, billingCycle } = req.body;
    const receipt = `sub_${req.user.id}_${Date.now()}`;
    const order = await createRazorpayOrder(amount, 'INR', receipt, { userId: req.user.id, plan, billingCycle });
    res.json({ success: true, data: { orderId: order.id, amount: order.amount, currency: order.currency, key: process.env.RAZORPAY_KEY_ID } });
  } catch (err) {
    next(err);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan, billingCycle, userType } = req.body;
    const isValid = verifyRazorpayPayment(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    if (!isValid) return res.status(400).json({ success: false, message: 'Payment verification failed' });

    const planConfig = {
      silver: { maxListings: 20, featuredListings: 2, monthlyLeads: 50, prioritySupport: false, analyticsAccess: true, verifiedBadge: false },
      gold: { maxListings: 50, featuredListings: 5, monthlyLeads: 150, prioritySupport: true, analyticsAccess: true, verifiedBadge: true },
      platinum: { maxListings: -1, featuredListings: 15, monthlyLeads: -1, prioritySupport: true, analyticsAccess: true, verifiedBadge: true },
    };

    const priceMap = { silver: { monthly: 999, quarterly: 2499, yearly: 8999 }, gold: { monthly: 2499, quarterly: 6499, yearly: 23999 }, platinum: { monthly: 4999, quarterly: 12999, yearly: 47999 } };
    const durationMap = { monthly: 30, quarterly: 90, yearly: 365 };

    const subscription = await Subscription.create({
      user: req.user.id,
      userType: userType || 'agent',
      plan,
      features: planConfig[plan] || planConfig.silver,
      price: priceMap[plan]?.[billingCycle] || 999,
      billingCycle,
      startDate: new Date(),
      endDate: new Date(Date.now() + (durationMap[billingCycle] || 30) * 24 * 60 * 60 * 1000),
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      invoices: [{ invoiceNumber: `INV-${Date.now()}`, amount: priceMap[plan]?.[billingCycle] || 999, paidAt: new Date(), paymentMethod: 'razorpay', transactionId: razorpay_payment_id, status: 'paid' }],
    });

    res.json({ success: true, data: subscription });
  } catch (err) {
    next(err);
  }
};

exports.getMySubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({ user: req.user.id, status: 'active' }).sort('-createdAt');
    res.json({ success: true, data: subscription });
  } catch (err) {
    next(err);
  }
};

exports.getPaymentHistory = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({ user: req.user.id }).sort('-createdAt');
    res.json({ success: true, data: subscriptions });
  } catch (err) {
    next(err);
  }
};

exports.requestRefund = async (req, res, next) => {
  try {
    const { subscriptionId } = req.body;
    const subscription = await Subscription.findById(subscriptionId);
    if (!subscription) return res.status(404).json({ success: false, message: 'Subscription not found' });
    if (subscription.user.toString() !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const refund = await refundPayment(subscription.paymentId, subscription.price);
    subscription.status = 'cancelled';
    await subscription.save();
    res.json({ success: true, data: refund });
  } catch (err) {
    next(err);
  }
};

exports.getPlans = async (req, res) => {
  const plans = {
    agent: [
      { plan: 'free', price: 0, features: { maxListings: 5, featuredListings: 0, monthlyLeads: 10, prioritySupport: false, analyticsAccess: false, verifiedBadge: false } },
      { plan: 'silver', prices: { monthly: 999, quarterly: 2499, yearly: 8999 }, features: { maxListings: 20, featuredListings: 2, monthlyLeads: 50, prioritySupport: false, analyticsAccess: true, verifiedBadge: false } },
      { plan: 'gold', prices: { monthly: 2499, quarterly: 6499, yearly: 23999 }, features: { maxListings: 50, featuredListings: 5, monthlyLeads: 150, prioritySupport: true, analyticsAccess: true, verifiedBadge: true } },
      { plan: 'platinum', prices: { monthly: 4999, quarterly: 12999, yearly: 47999 }, features: { maxListings: -1, featuredListings: 15, monthlyLeads: -1, prioritySupport: true, analyticsAccess: true, verifiedBadge: true } },
    ],
    vendor: [
      { plan: 'free', price: 0, features: { monthlyLeads: 10, priorityPlacement: false } },
      { plan: 'premium', prices: { monthly: 1499, quarterly: 3999, yearly: 14999 }, features: { monthlyLeads: -1, priorityPlacement: true } },
    ],
    builder: [
      { plan: 'free', price: 0, features: { projectListings: 2, premiumVisibility: false } },
      { plan: 'silver', prices: { monthly: 4999, quarterly: 12999, yearly: 47999 }, features: { projectListings: 10, premiumVisibility: true } },
      { plan: 'gold', prices: { monthly: 9999, quarterly: 24999, yearly: 89999 }, features: { projectListings: -1, premiumVisibility: true } },
    ],
  };
  res.json({ success: true, data: plans });
};

exports.webhookHandler = async (req, res) => {
  const crypto = require('crypto');
  const signature = req.headers['x-razorpay-signature'];
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(JSON.stringify(req.body))
    .digest('hex');

  if (signature !== expectedSignature) return res.status(400).json({ success: false });

  const event = req.body.event;
  if (event === 'payment.captured') {
    console.log('Payment captured:', req.body.payload.payment.entity.id);
  } else if (event === 'subscription.charged') {
    console.log('Subscription charged:', req.body.payload.subscription.entity.id);
  }

  res.json({ success: true });
};
