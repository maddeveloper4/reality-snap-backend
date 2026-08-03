/**
 * Auth rate limiting.
 *
 * Encodes the two properties that matter, both of which were only ever checked
 * by hand before:
 *   1. repeated failures against an account are blocked (brute-force defence);
 *   2. that block is scoped to the *account*, not just the IP — an earlier
 *      IP-only key meant one attacker behind a shared NAT locked out everyone.
 *
 * Rate limiting is disabled for the rest of the suite, so this file builds its
 * own app with it switched on. The limiter uses an in-memory store per app
 * instance, so counters start clean here.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const app = createApp({ rateLimit: true });
const V = `/api/${process.env.API_VERSION || 'v1'}`;

const login = (email, password) =>
  request(app).post(`${V}/auth/login`).send({ email, password });

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('auth rate limiting', () => {
  it('blocks repeated failed logins against one account', async () => {
    const statuses = [];
    for (let i = 0; i < 12; i += 1) {
      const res = await login('admin@demo.com', 'definitely-wrong');
      statuses.push(res.status);
    }

    // The first attempts are ordinary auth failures...
    expect(statuses[0]).toBe(401);
    // ...and the tail is throttled.
    expect(statuses[statuses.length - 1]).toBe(429);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
  });

  it('does not lock out a different account from the same IP', async () => {
    // admin@demo.com is already throttled by the test above; other accounts
    // must be unaffected because the key includes the target email.
    const buyer = await login('buyer@demo.com', 'Demo@123');
    expect(buyer.status).toBe(200);

    const agent = await login('agent@demo.com', 'Demo@123');
    expect(agent.status).toBe(200);
  });

  it('keeps the attacked account throttled even with the right password', async () => {
    const res = await login('admin@demo.com', 'Admin@123');
    expect(res.status).toBe(429);
  });

  it('leaves non-auth routes on the ordinary global budget', async () => {
    const res = await request(app).get(`${V}/properties?limit=1`);
    expect(res.status).toBe(200);
  });
});
