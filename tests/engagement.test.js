/**
 * Reviews, notifications and the AI calculators — the remaining consumer
 * surfaces with no coverage. The calculators are pure functions of their query
 * params, so they're worth asserting precisely: a silent change there produces
 * confidently wrong money figures rather than an obvious failure.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const app = createApp({ rateLimit: false });
const V = `/api/${process.env.API_VERSION || 'v1'}`;

const tokens = {};

const call = (path, { method = 'GET', body, token } = {}) => {
  let req = request(app)[method.toLowerCase()](`${V}${path}`);
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (body) req = req.send(body);
  return req;
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  for (const [role, creds] of Object.entries({
    buyer: { email: 'buyer@demo.com', password: 'Demo@123' },
  })) {
    const res = await call('/auth/login', { method: 'POST', body: creds });
    tokens[role] = res.body?.token || res.body?.data?.token;
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('reviews', () => {
  it('lists reviews without authentication', async () => {
    const res = await call('/reviews');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('rejects an anonymous review', async () => {
    const res = await call('/reviews', {
      method: 'POST',
      body: { rating: 5, comment: 'great' },
    });
    expect(res.status).toBe(401);
  });
});

describe('notifications', () => {
  it('rejects anonymous access', async () => {
    const res = await call('/notifications');
    expect(res.status).toBe(401);
  });

  it("returns the signed-in user's notifications", async () => {
    const res = await call('/notifications', { token: tokens.buyer });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('marks all as read', async () => {
    const res = await call('/notifications/read-all', {
      method: 'PUT',
      token: tokens.buyer,
    });
    expect(res.status).toBe(200);
  });
});

describe('EMI calculator', () => {
  // tenure is in MONTHS.
  const emiOf = (r) => Number(r.body.data?.emi);

  it('computes a known loan correctly', async () => {
    // ₹50,00,000 at 8.5% over 240 months → EMI ≈ ₹43,391.
    const res = await call('/ai/emi-calculator?loanAmount=5000000&interestRate=8.5&tenure=240');
    expect(res.status).toBe(200);
    expect(emiOf(res)).toBeGreaterThan(43000);
    expect(emiOf(res)).toBeLessThan(43800);
  });

  it('returns coherent totals', async () => {
    const res = await call('/ai/emi-calculator?loanAmount=5000000&interestRate=8.5&tenure=240');
    const { emi, totalPayment, totalInterest, principal } = res.body.data;
    expect(principal).toBe(5000000);
    expect(totalPayment).toBeGreaterThan(principal);
    expect(Math.abs(totalInterest - (totalPayment - principal))).toBeLessThanOrEqual(1);
    expect(Math.abs(totalPayment - emi * 240)).toBeLessThanOrEqual(240);
  });

  it('scales with the loan amount', async () => {
    const small = await call('/ai/emi-calculator?loanAmount=1000000&interestRate=8.5&tenure=240');
    const large = await call('/ai/emi-calculator?loanAmount=5000000&interestRate=8.5&tenure=240');
    expect(emiOf(large)).toBeGreaterThan(emiOf(small));
  });

  it('handles a 0% loan as simple division rather than dividing by zero', async () => {
    const res = await call('/ai/emi-calculator?loanAmount=1200000&interestRate=0&tenure=12');
    expect(res.status).toBe(200);
    expect(emiOf(res)).toBe(100000);
  });

  it('rejects missing params instead of returning nulls', async () => {
    const res = await call('/ai/emi-calculator');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects nonsense params', async () => {
    const res = await call('/ai/emi-calculator?loanAmount=abc&interestRate=8.5&tenure=240');
    expect(res.status).toBe(400);
  });
});

describe('affordability', () => {
  it('responds for a plausible income', async () => {
    const res = await call('/ai/affordability?income=150000&expenses=40000&tenure=20&rate=8.5');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
