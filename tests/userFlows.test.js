/**
 * Consumer-facing surfaces that had no coverage: search, saved searches and
 * leads. These are the paths a buyer actually touches, and each one is a
 * contract the mobile app now depends on.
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
    agent: { email: 'agent@demo.com', password: 'Demo@123' },
  })) {
    const res = await call('/auth/login', { method: 'POST', body: creds });
    tokens[role] = res.body?.token || res.body?.data?.token;
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('search', () => {
  it('returns results for a locality term', async () => {
    const res = await call('/search?q=Jubilee');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('serves autocomplete suggestions', async () => {
    const res = await call('/search/autocomplete?q=Jub');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('handles an empty query without erroring', async () => {
    const res = await call('/search?q=');
    expect(res.status).toBeLessThan(500);
  });
});

describe('saved searches', () => {
  let savedId;

  it('rejects anonymous access', async () => {
    const res = await call('/saved-searches');
    expect(res.status).toBe(401);
  });

  it('creates one for the signed-in buyer', async () => {
    const res = await call('/saved-searches', {
      method: 'POST',
      token: tokens.buyer,
      body: {
        name: 'Jubilee Hills 3BHK',
        filters: { locality: 'Jubilee Hills', bedrooms: 3, listingType: 'buy' },
      },
    });
    expect([200, 201]).toContain(res.status);
    savedId = res.body?.data?._id;
    expect(savedId).toBeTruthy();
  });

  it('lists it back for that user', async () => {
    const res = await call('/saved-searches', { token: tokens.buyer });
    expect(res.status).toBe(200);
    expect(res.body.data.some((s) => s._id === savedId)).toBe(true);
  });

  it('does not leak it to another user', async () => {
    const res = await call('/saved-searches', { token: tokens.agent });
    expect(res.status).toBe(200);
    expect(res.body.data.some((s) => s._id === savedId)).toBe(false);
  });

  it('deletes it', async () => {
    const res = await call(`/saved-searches/${savedId}`, {
      method: 'DELETE',
      token: tokens.buyer,
    });
    expect(res.status).toBe(200);
  });
});

describe('vendor quotes', () => {
  it('persists the enquiry rather than only bumping a counter', async () => {
    const vendors = await call('/vendors?limit=1');
    const vendorId = vendors.body?.data?.[0]?._id;
    expect(vendorId).toBeTruthy();

    const sent = await call(`/vendors/${vendorId}/quote`, {
      method: 'POST',
      token: tokens.buyer,
      body: {
        name: 'Suite Tester',
        email: 'suite@example.com',
        mobile: '9000000000',
        message: 'Suite enquiry',
      },
    });
    expect([200, 201]).toContain(sent.status);

    // It must be retrievable — previously the details were discarded entirely.
    const mine = await call('/leads/my-leads?as=buyer', { token: tokens.buyer });
    const lead = mine.body.data.find(
      (l) => l.type === 'quote_request' && l.contact?.email === 'suite@example.com',
    );
    expect(lead).toBeTruthy();
    expect(lead.contact.name).toBe('Suite Tester');
    expect(lead.contact.phone).toBe('9000000000');
    expect(lead.message).toBe('Suite enquiry');
  });
});

describe('saved addresses', () => {
  let addressId;

  it('rejects anonymous access', async () => {
    const res = await call('/users/addresses');
    expect(res.status).toBe(401);
  });

  it('stores an address for the signed-in user', async () => {
    const res = await call('/users/addresses', {
      method: 'POST',
      token: tokens.buyer,
      body: {
        label: 'home',
        line1: 'Flat 402, Suite Towers',
        landmark: 'Near metro',
        locality: 'Jubilee Hills',
        pincode: '500033',
      },
    });
    expect(res.status).toBe(201);
    addressId = res.body.data._id;
    expect(res.body.data.line1).toBe('Flat 402, Suite Towers');
    // First address becomes the default automatically.
    expect(res.body.data.isDefault).toBe(true);
    // Hyderabad-only platform: city/state are filled in, not asked for.
    expect(res.body.data.city).toBe('Hyderabad');
  });

  it('lists it back', async () => {
    const res = await call('/users/addresses', { token: tokens.buyer });
    expect(res.status).toBe(200);
    expect(res.body.data.some((a) => a._id === addressId)).toBe(true);
  });

  it('does not leak it to another user', async () => {
    const res = await call('/users/addresses', { token: tokens.agent });
    expect(res.status).toBe(200);
    expect(res.body.data.some((a) => a._id === addressId)).toBe(false);
  });

  it('rejects an address with neither locality nor street line', async () => {
    const res = await call('/users/addresses', {
      method: 'POST',
      token: tokens.buyer,
      body: {},
    });
    expect(res.status).toBe(400);
  });

  it('deletes it', async () => {
    const res = await call(`/users/addresses/${addressId}`, {
      method: 'DELETE',
      token: tokens.buyer,
    });
    expect(res.status).toBe(200);

    const after = await call('/users/addresses', { token: tokens.buyer });
    expect(after.body.data.some((a) => a._id === addressId)).toBe(false);
  });
});

describe('leads', () => {
  let propertyId;

  beforeAll(async () => {
    const list = await call('/properties?limit=1');
    propertyId = list.body?.data?.[0]?._id;
  });

  it('rejects an anonymous enquiry', async () => {
    const res = await call('/leads', {
      method: 'POST',
      body: { property: propertyId, type: 'property_inquiry', message: 'hi' },
    });
    expect(res.status).toBe(401);
  });

  it('accepts an enquiry from a signed-in buyer', async () => {
    expect(propertyId).toBeTruthy();
    const res = await call('/leads', {
      method: 'POST',
      token: tokens.buyer,
      body: {
        property: propertyId,
        type: 'property_inquiry',
        message: 'Is this still available?',
      },
    });
    expect([200, 201]).toContain(res.status);
  });

  it('rejects an enquiry against a property that does not exist', async () => {
    const ghost = new mongoose.Types.ObjectId().toString();
    const res = await call('/leads', {
      method: 'POST',
      token: tokens.buyer,
      body: { property: ghost, type: 'property_inquiry', message: 'hi' },
    });
    expect(res.status).toBe(404);
  });

  it('routes the enquiry to the property owner, not a client-supplied seller', async () => {
    const stranger = new mongoose.Types.ObjectId().toString();
    const res = await call('/leads', {
      method: 'POST',
      token: tokens.buyer,
      body: {
        property: propertyId,
        seller: stranger, // forged — must be ignored
        type: 'property_inquiry',
        message: 'routing check',
      },
    });
    expect([200, 201]).toContain(res.status);
    expect(String(res.body.data.seller)).not.toBe(stranger);
  });

  it('returns the buyer\'s own enquiries with ?as=buyer', async () => {
    const res = await call('/leads/my-leads?as=buyer', { token: tokens.buyer });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    // Each row must carry the property so a "Contacted" list can render it.
    expect(res.body.data[0].property).toBeTruthy();
  });

  it('still defaults to the seller side, so agents are unaffected', async () => {
    // A buyer has no inbound leads, so the default view is empty for them.
    const res = await call('/leads/my-leads', { token: tokens.buyer });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(0);
  });

  it("exposes the agent's own leads", async () => {
    const res = await call('/leads/my-leads', { token: tokens.agent });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
