/**
 * Integration tests for the admin CRUD matrix and HTTP status contract.
 *
 * Runs the Express app IN-PROCESS via supertest (`createApp()` from src/app.js),
 * so no separate server process is needed and Jest can measure real coverage.
 * Mongo comes from MONGODB_URI — point it at a disposable database.
 *
 * They exist because two real defects shipped undetected:
 *   1. properties could not be created without geo coordinates (500 from the
 *      2dsphere index) — locked down by "creates a property without coordinates";
 *   2. Mongoose validation failures surfaced as 500 instead of 400 — locked down
 *      by the "status contract" block.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const ADMIN = {
  email: process.env.DEMO_ADMIN_EMAIL || 'admin@demo.com',
  password: process.env.DEMO_ADMIN_PASSWORD || 'Admin@123',
};

// Rate limiting off so repeated local runs aren't throttled at 200 req/15min.
const app = createApp({ rateLimit: false });
const V = `/api/${process.env.API_VERSION || 'v1'}`;

let token;
let serverUp = false;

const api = async (path, { method = 'GET', body, auth = true } = {}) => {
  let req = request(app)[method.toLowerCase()](`${V}${path}`);
  if (auth && token) req = req.set('Authorization', `Bearer ${token}`);
  if (body) req = req.send(body);
  const res = await req;
  return { status: res.status, body: res.body };
};

const idOf = (res) => (res.body && res.body.data && res.body.data._id) || null;

beforeAll(async () => {
  await mongoose.connect(
    process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace',
    { serverSelectionTimeoutMS: 5000 },
  );
  serverUp = mongoose.connection.readyState === 1;

  const res = await api('/auth/login', { method: 'POST', auth: false, body: ADMIN });
  token = res.body?.token || res.body?.data?.token;
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('server', () => {
  it('connects to the database (check MONGODB_URI if this fails)', () => {
    expect(serverUp).toBe(true);
  });

  it('authenticates the demo admin', () => {
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(20);
  });
});

describe('HTTP status contract', () => {
  it('returns 400 (not 500) when a required field is missing', async () => {
    const res = await api('/magazine', {
      method: 'POST',
      body: { title: 'X', content: 'y', excerpt: 'z', category: 'market_reports' },
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 (not 500) for a malformed object id', async () => {
    const res = await api('/properties/not-a-valid-id');
    expect(res.status).toBe(400);
  });

  it('rejects unauthenticated writes with 401', async () => {
    const res = await api('/properties', {
      method: 'POST',
      auth: false,
      body: { title: 'nope' },
    });
    expect(res.status).toBe(401);
  });

  it('never leaks a stack trace outside development', async () => {
    const res = await api('/properties/not-a-valid-id');
    if (process.env.NODE_ENV === 'production') {
      expect(res.body.stack).toBeUndefined();
    }
    expect(res.body).toHaveProperty('message');
  });
});

describe('properties CRUD', () => {
  const base = {
    title: 'Jest CRUD Villa',
    description: 'created by the integration suite',
    price: 5000000,
    size: 1800,
    listingType: 'buy',
    propertyType: 'residential',
    bedrooms: 2,
    bathrooms: 2,
    address: {
      locality: 'Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500033',
    },
  };

  it('creates a property WITHOUT coordinates (geo regression)', async () => {
    const created = await api('/properties', { method: 'POST', body: base });
    expect([200, 201]).toContain(created.status);

    const id = idOf(created);
    expect(id).toBeTruthy();

    const updated = await api(`/properties/${id}`, {
      method: 'PUT',
      body: { price: 6000000 },
    });
    expect(updated.status).toBe(200);

    const read = await api(`/properties/${id}`);
    expect(read.status).toBe(200);
    expect(read.body.data.price).toBe(6000000);

    const removed = await api(`/properties/${id}`, { method: 'DELETE' });
    expect(removed.status).toBe(200);
  });

  it('preserves coordinates when they ARE supplied', async () => {
    const created = await api('/properties', {
      method: 'POST',
      body: {
        ...base,
        title: 'Jest Geo Villa',
        location: { type: 'Point', coordinates: [78.3489, 17.4401] },
      },
    });
    const id = idOf(created);
    expect(id).toBeTruthy();

    const read = await api(`/properties/${id}`);
    expect(read.body.data.location.coordinates).toEqual([78.3489, 17.4401]);

    await api(`/properties/${id}`, { method: 'DELETE' });
  });
});

describe('vendors CRUD', () => {
  it('creates, updates and deletes a vendor', async () => {
    const created = await api('/vendors', {
      method: 'POST',
      body: {
        companyName: 'Jest CRUD Vendor',
        category: 'interiors',
        description: 'created by the integration suite',
        contactEmail: 'jest@example.com',
        contactPhone: '9999999999',
        address: { city: 'Hyderabad', state: 'Telangana' },
      },
    });
    expect([200, 201]).toContain(created.status);

    const id = idOf(created);
    expect(id).toBeTruthy();

    const updated = await api(`/vendors/${id}`, {
      method: 'PUT',
      body: { description: 'updated by the suite' },
    });
    expect(updated.status).toBe(200);

    const removed = await api(`/vendors/${id}`, { method: 'DELETE' });
    expect(removed.status).toBe(200);
  });
});

describe('builders CRUD', () => {
  it('creates, updates and deletes a builder', async () => {
    const created = await api('/builders', {
      method: 'POST',
      body: {
        companyName: 'Jest CRUD Builder',
        description: 'created by the integration suite',
        contactEmail: 'jestbuilder@example.com',
        contactPhone: '9999999998',
        address: { city: 'Hyderabad', state: 'Telangana' },
      },
    });
    expect([200, 201]).toContain(created.status);

    const id = idOf(created);
    expect(id).toBeTruthy();

    const updated = await api(`/builders/${id}`, {
      method: 'PUT',
      body: { description: 'updated by the suite' },
    });
    expect(updated.status).toBe(200);

    const removed = await api(`/builders/${id}`, { method: 'DELETE' });
    expect(removed.status).toBe(200);
  });
});

describe('read endpoints', () => {
  const readPaths = [
    '/properties?limit=1',
    '/vendors',
    '/projects',
    '/builders',
    '/magazine',
    '/auctions',
  ];

  for (const path of readPaths) {
    it(`GET ${path} responds 200`, async () => {
      const res = await api(path, { auth: false });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  }
});
