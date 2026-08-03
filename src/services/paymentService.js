const razorpay = require('../config/razorpay');
const crypto = require('crypto');

const createRazorpayOrder = async (amount, currency = 'INR', receipt, notes = {}) => {
  const order = await razorpay.orders.create({
    amount: amount * 100,
    currency,
    receipt,
    notes,
  });
  return order;
};

const verifyRazorpayPayment = (orderId, paymentId, signature) => {
  const generatedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return generatedSignature === signature;
};

const createRazorpaySubscription = async (planId, customerId, totalCount = 12) => {
  const subscription = await razorpay.subscriptions.create({
    plan_id: planId,
    customer_id: customerId,
    total_count: totalCount,
    quantity: 1,
  });
  return subscription;
};

const refundPayment = async (paymentId, amount) => {
  const refund = await razorpay.payments.refund(paymentId, { amount: amount * 100 });
  return refund;
};

const fetchPayment = async (paymentId) => {
  return await razorpay.payments.fetch(paymentId);
};

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  createRazorpaySubscription,
  refundPayment,
  fetchPayment,
};
