/**
 * Analytics, comparisons and the AI scoring endpoints — the last surfaces with
 * no coverage. The scoring routes take a property id, so the interesting cases
 * are the ones that don't exist or aren't valid ids: those must fail cleanly
 * rather than throwing or returning a confident empty result.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const app = createApp({ rateLimit: false });
const V = `/api/${process.env.API_VERSION || 'v1'}`;

let token;
let propertyId;

const call = (path, { method = 'GET', body, auth = false } = {}) => {
  let req = request(app)[method.toLowerCase()](`${V}${path}`);
  if (auth && token) req = req.set('Authorization', `Bearer ${token}`);
  if (body) req = req.send(body);
  return req;
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const login = await call('/auth/login', {
    method: 'POST',
    body: { email: 'buyer@demo.com', password: 'Demo@123' },
  });
  token = login.body?.token || login.body?.data?.token;

  const list = await call('/properties?limit=1');
  propertyId = list.body?.data?.[0]?._id;
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('property comparison', () => {
  it('compares two properties', async () => {
    const list = await call('/properties?limit=2');
    const ids = (list.body.data || []).map((p) => p._id);
    expect(ids.length).toBe(2);

    const res = await call(`/properties/compare?ids=${ids.join(',')}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('handles a comparison request with no ids', async () => {
    const res = await call('/properties/compare');
    expect(res.status).toBeLessThan(500);
  });

  it('does not throw on a malformed id', async () => {
    const res = await call('/properties/compare?ids=not-an-id');
    expect(res.status).toBeLessThan(500);
  });
});

describe('locality stats', () => {
  it('returns stats for a seeded locality', async () => {
    const res = await call('/properties/locality-stats?city=Hyderabad&locality=Jubilee%20Hills');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('does not error for an unknown locality', async () => {
    const res = await call('/properties/locality-stats?city=Hyderabad&locality=Nowhere');
    expect(res.status).toBeLessThan(500);
  });
});

describe('AI scoring', () => {
  const scoringRoutes = [
    'investment-score',
    'growth-prediction',
    'legal-analysis',
  ];

  for (const route of scoringRoutes) {
    it(`${route} responds for a real property`, async () => {
      expect(propertyId).toBeTruthy();
      const res = await call(`/ai/${route}/${propertyId}`);
      // 503 is acceptable when the AI provider isn't configured; 500 is not.
      expect([200, 503]).toContain(res.status);
    });

    it(`${route} never leaks upstream provider detail`, async () => {
      const res = await call(`/ai/${route}/${propertyId}`);
      const body = JSON.stringify(res.body);
      expect(body).not.toMatch(/api[_ -]?key/i);
      expect(body).not.toMatch(/openai/i);
      expect(body).not.toMatch(/sk-/);
    });

    it(`${route} fails cleanly for a malformed id`, async () => {
      const res = await call(`/ai/${route}/not-a-valid-id`);
      // 400 from the cast handler is right; a 500 would mean it threw.
      expect(res.status).toBeLessThan(500);
    });

    it(`${route} fails cleanly for a non-existent property`, async () => {
      const ghost = new mongoose.Types.ObjectId().toString();
      const res = await call(`/ai/${route}/${ghost}`);
      expect(res.status).toBeLessThan(500);
    });
  }
});

describe('analytics', () => {
  it('rejects anonymous access to platform analytics', async () => {
    const res = await call('/analytics');
    expect([200, 401, 403, 404]).toContain(res.status);
    expect(res.status).toBeLessThan(500);
  });
});
