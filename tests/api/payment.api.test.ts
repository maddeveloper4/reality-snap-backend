import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Payment & Subscription Supertest with Real MongoDB Container', () => {
  let token: string;
  let razorpayOrderId: string;
  let subscriptionId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Paying Subscriber',
      email: 'subscriber@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    token = regRes.body.data?.tokens?.accessToken || regRes.body.data?.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/payments/create-order - create Razorpay order', async () => {
    const response = await request(app)
      .post('/api/v1/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({
        plan: 'gold',
        billingCycle: 'monthly',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.amount).toBe(2499);
    razorpayOrderId = response.body.data.orderId;
  });

  it('POST /api/v1/payments/verify - verify payment signature & activate subscription', async () => {
    const response = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpayOrderId,
        razorpayPaymentId: 'pay_mock_12345678',
        razorpaySignature: 'mock_signature',
        plan: 'gold',
        billingCycle: 'monthly',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.subscription.status).toBe('active');
    subscriptionId = response.body.data.subscription._id;
  });

  it('GET /api/v1/payments/subscription/my - get active subscription', async () => {
    const response = await request(app)
      .get('/api/v1/payments/subscription/my')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.plan).toBe('gold');
  });

  it('GET /api/v1/payments/subscription/history - fetch billing transactions history', async () => {
    const response = await request(app)
      .get('/api/v1/payments/subscription/history')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('PUT /api/v1/payments/subscription/:id/cancel - cancel subscription', async () => {
    const response = await request(app)
      .put(`/api/v1/payments/subscription/${subscriptionId}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toContain('cancelled successfully');
  });

  it('POST /api/v1/payments/webhook - process payment.captured event without user auth', async () => {
    // Create new order to test webhook fulfillment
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
              id: 'pay_webhook_999',
              order_id: webhookOrderId,
            },
          },
        },
      });

    expect(webhookRes.status).toBe(200);
    expect(webhookRes.body.success).toBe(true);
  });
});

