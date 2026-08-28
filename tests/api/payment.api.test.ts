import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';

describe('API: Payment & Subscription Supertest with Real MongoDB Container', () => {
  let token: string;
  let adminToken: string;
  let razorpayOrderId: string;
  let subscriptionId: string;
  let transactionId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Paying Subscriber',
      email: 'subscriber.payment@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    token = regRes.body.data?.tokens?.accessToken || regRes.body.data?.accessToken;

    const adminRegRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Platform Admin',
      email: 'admin.payment@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminId = adminRegRes.body.data?.user?._id || adminRegRes.body.data?.user?.id;
    await User.findByIdAndUpdate(adminId, { role: 'admin' });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin.payment@example.com',
      password: 'Password123!',
    });
    adminToken = loginRes.body.data?.tokens?.accessToken || loginRes.body.data?.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('GET /api/v1/payments/coupons/active - fetch active promo coupons', async () => {
    const res = await request(app).get('/api/v1/payments/coupons/active');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/payments/apply-coupon - validate discount coupon', async () => {
    const res = await request(app)
      .post('/api/v1/payments/apply-coupon')
      .set('Authorization', `Bearer ${token}`)
      .send({
        couponCode: 'REALITY50',
        plan: 'gold',
        billingCycle: 'monthly',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.discountAmount).toBe(1000);
    expect(res.body.data.finalAmount).toBe(1499);
  });

  it('POST /api/v1/payments/create-order - create Razorpay order with discount coupon', async () => {
    const res = await request(app)
      .post('/api/v1/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({
        plan: 'gold',
        billingCycle: 'monthly',
        couponCode: 'REALITY50',
        gateway: 'razorpay',
        state: 'Telangana',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBe(1499);
    expect(res.body.data.discountAmount).toBe(1000);
    expect(res.body.data.orderId).toBeDefined();
    expect(res.body.data.id).toBe(res.body.data.orderId);
    expect(res.body.data.keyId).toBeDefined();

    razorpayOrderId = res.body.data.orderId;
  });

  it('POST /api/v1/payments/create-order - supports client planId backward compatibility', async () => {
    const res = await request(app)
      .post('/api/v1/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({
        planId: 'silver',
        billingCycle: 'monthly',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.plan).toBe('silver');
    expect(res.body.data.amount).toBe(999);
    expect(res.body.data.orderId).toBeDefined();
    expect(res.body.data.id).toBe(res.body.data.orderId);
  });

  it('POST /api/v1/payments/verify - verify payment signature & activate subscription', async () => {
    const res = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpayOrderId,
        razorpayPaymentId: 'pay_mock_12345678',
        razorpaySignature: 'mock_signature',
        plan: 'gold',
        billingCycle: 'monthly',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.subscription.status).toBe('active');
    subscriptionId = res.body.data.subscription._id;
    transactionId = res.body.data.transaction._id;
  });

  it('GET /api/v1/payments/invoice/:transactionId - retrieve GST tax invoice', async () => {
    const res = await request(app)
      .get(`/api/v1/payments/invoice/${transactionId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.invoiceNumber).toBeDefined();
    expect(res.body.data.sellerDetails.gstin).toBe('36AABCR1234F1Z5');
    expect(res.body.data.financialSummary.grandTotal).toBe(1499);
    expect(res.body.data.isTaxInvoiceVerified).toBe(true);
  });

  it('GET /api/v1/payments/subscription/my - get active subscription', async () => {
    const res = await request(app)
      .get('/api/v1/payments/subscription/my')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.plan).toBe('gold');
  });

  it('GET /api/v1/payments/subscription/history - fetch billing transactions history', async () => {
    const res = await request(app)
      .get('/api/v1/payments/subscription/history')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/v1/payments/subscription/renew - renew subscription', async () => {
    const res = await request(app)
      .post('/api/v1/payments/subscription/renew')
      .set('Authorization', `Bearer ${token}`)
      .send({ subscriptionId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('renewed');
  });

  it('POST /api/v1/payments/transactions/:id/refund - submit refund request', async () => {
    const res = await request(app)
      .post(`/api/v1/payments/transactions/${transactionId}/refund`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Plan purchased in error, requesting refund to original source' });

    expect(res.status).toBe(200);
    expect(res.body.data.refundStatus).toBe('requested');
  });

  it('PUT /api/v1/payments/subscription/:id/cancel - cancel subscription', async () => {
    const res = await request(app)
      .put(`/api/v1/payments/subscription/${subscriptionId}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('cancelled successfully');
  });

  it('POST /api/v1/payments/create-order & verify-stripe - international Stripe checkout', async () => {
    const orderRes = await request(app)
      .post('/api/v1/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({
        plan: 'silver',
        billingCycle: 'monthly',
        gateway: 'stripe',
        state: 'Telangana',
      });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.gateway).toBe('stripe');
    const paymentIntentId = orderRes.body.data.paymentIntentId;

    const verifyRes = await request(app)
      .post('/api/v1/payments/verify-stripe')
      .set('Authorization', `Bearer ${token}`)
      .send({
        paymentIntentId,
        plan: 'silver',
        billingCycle: 'monthly',
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.subscription.gateway).toBe('stripe');
  });

  it('POST /api/v1/payments/webhook - process payment.captured event without user auth', async () => {
    const orderRes = await request(app)
      .post('/api/v1/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({
        plan: 'silver',
        billingCycle: 'yearly',
      });
    const webhookOrderId = orderRes.body.data.orderId;

    const webhookRes = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-razorpay-signature', 'mock_webhook_signature')
      .send({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_hook_123',
              order_id: webhookOrderId,
              amount: 999900,
              status: 'captured',
            },
          },
        },
      });

    expect(webhookRes.status).toBe(200);
    expect(webhookRes.body.data.processed).toBe(true);
  });

  it('POST /api/v1/payments/webhook - process payment.failed event', async () => {
    const webhookRes = await request(app)
      .post('/api/v1/payments/webhook')
      .set('x-razorpay-signature', 'mock_webhook_signature')
      .send({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_failed_123',
              order_id: 'order_non_existent',
              error_description: 'Card declined',
            },
          },
        },
      });

    expect(webhookRes.status).toBe(200);
    expect(webhookRes.body.data.processed).toBe(true);
  });

  it('GET /api/v1/payments/admin/analytics - retrieve subscription & revenue analytics', async () => {
    const res = await request(app)
      .get('/api/v1/payments/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.activeSubscribers).toBeDefined();
    expect(res.body.data.financials).toBeDefined();
    expect(res.body.data.financials.mrr).toBeGreaterThanOrEqual(0);
  });
});
