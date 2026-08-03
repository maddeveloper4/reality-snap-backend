/**
 * Payments, subscriptions and uploads.
 *
 * Razorpay/Stripe/S3 credentials aren't present in the test environment, so
 * this covers what's verifiable without them — and that's the security-critical
 * half anyway: every one of these endpoints moves money or accepts files, so
 * the guards matter more than the happy path.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const app = createApp({ rateLimit: false });
const V = `/api/${process.env.API_VERSION || 'v1'}`;

let token;

const call = (path, { method = 'GET', body, auth = false } = {}) => {
  let req = request(app)[method.toLowerCase()](`${V}${path}`);
  if (auth && token) req = req.set('Authorization', `Bearer ${token}`);
  if (body) req = req.send(body);
  return req;
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const res = await call('/auth/login', {
    method: 'POST',
    body: { email: 'buyer@demo.com', password: 'Demo@123' },
  });
  token = res.body?.token || res.body?.data?.token;
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('subscription plans', () => {
  it('lists plans publicly', async () => {
    const res = await call('/payments/plans');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('payment guards', () => {
  const protectedRoutes = [
    ['post', '/payments/create-order'],
    ['post', '/payments/verify'],
    ['get', '/payments/my-subscription'],
    ['get', '/payments/history'],
  ];

  for (const [method, path] of protectedRoutes) {
    it(`${method.toUpperCase()} ${path} rejects anonymous callers`, async () => {
      const res = await call(path, { method });
      expect(res.status).toBe(401);
    });
  }

  it('does not create an order without an amount or plan', async () => {
    const res = await call('/payments/create-order', {
      method: 'post',
      auth: true,
      body: {},
    });
    // Must not silently succeed with an undefined amount.
    expect(res.status).not.toBe(200);
    expect(res.status).not.toBe(201);
  });

  it('does not accept an unsigned payment verification', async () => {
    const res = await call('/payments/verify', {
      method: 'post',
      auth: true,
      body: {
        razorpay_order_id: 'order_fake',
        razorpay_payment_id: 'pay_fake',
        razorpay_signature: 'not-a-real-signature',
      },
    });
    // A forged signature must never be treated as a completed payment.
    expect(res.status).not.toBe(200);
  });
});

describe('subscription reads', () => {
  it('returns the signed-in user\'s subscription state', async () => {
    const res = await call('/subscriptions/my', { auth: true });
    expect(res.status).toBe(200);
  });

  it('rejects anonymous subscription reads', async () => {
    const res = await call('/subscriptions/my');
    expect(res.status).toBe(401);
  });
});

describe('upload guards', () => {
  const uploadRoutes = [
    '/uploads/property-images',
    '/uploads/documents',
    '/uploads/profile-image',
    '/uploads/vendor-portfolio',
  ];

  for (const path of uploadRoutes) {
    it(`${path} rejects anonymous uploads`, async () => {
      const res = await call(path, { method: 'post' });
      expect(res.status).toBe(401);
    });
  }
});
