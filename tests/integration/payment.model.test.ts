import { TestMongoContainer } from '../helpers/mongoContainer';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { User } from '../../src/modules/user/user.model';
import mongoose from 'mongoose';

describe('Integration: Payment Transaction & Subscription Models with Real MongoDB Container', () => {
  let userId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const user = await User.create({
      name: 'Paying Customer',
      email: 'payer@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    userId = user._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create transaction with GST tax breakdown and transition through statuses', async () => {
    const transaction = await Transaction.create({
      user: userId,
      amount: 11800,
      currency: 'INR',
      gateway: 'razorpay',
      razorpayOrderId: 'order_HYD_998877',
      status: 'pending',
      purpose: 'subscription',
      invoiceNumber: 'INV-2026-0001',
      gstBreakdown: {
        baseAmount: 10000,
        cgst: 900,
        sgst: 900,
        igst: 0,
        totalTax: 1800,
        sacCode: '998314',
      },
    });

    expect(transaction._id).toBeDefined();
    expect(transaction.gstBreakdown?.totalTax).toBe(1800);
    expect(transaction.status).toBe('pending');

    // Simulate payment confirmation
    transaction.status = 'success';
    transaction.razorpayPaymentId = 'pay_998877665544';
    transaction.razorpaySignature = 'sig_abcdef123456';
    await transaction.save();

    const savedTx = await Transaction.findOne({ invoiceNumber: 'INV-2026-0001' });
    expect(savedTx?.status).toBe('success');
    expect(savedTx?.razorpayPaymentId).toBe('pay_998877665544');
  });

  it('should enforce unique index constraint on invoiceNumber', async () => {
    await Transaction.create({
      user: userId,
      amount: 5000,
      purpose: 'listing_upgrade',
      invoiceNumber: 'INV-DUP-TEST',
    });
    await Transaction.syncIndexes();

    await expect(
      Transaction.create({
        user: userId,
        amount: 3000,
        purpose: 'lead_purchase',
        invoiceNumber: 'INV-DUP-TEST',
      })
    ).rejects.toThrow();
  });

  it('should create and query active user subscriptions', async () => {
    const startDate = new Date();
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const subscription = await Subscription.create({
      user: userId,
      plan: 'gold',
      billingCycle: 'monthly',
      status: 'active',
      gateway: 'razorpay',
      autoRenew: true,
      startDate,
      endDate,
    });

    expect(subscription._id).toBeDefined();
    expect(subscription.plan).toBe('gold');
    expect(subscription.autoRenew).toBe(true);

    const activeSubs = await Subscription.find({ user: userId, status: 'active' });
    expect(activeSubs.length).toBe(1);
  });
});
