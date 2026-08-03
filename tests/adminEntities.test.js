/**
 * Admin-scoped entity CRUD (/admin/entities/:type).
 *
 * Covers the authority these routes are meant to carry (an admin may edit and
 * delete records they do not own), the guard rails (unknown type, protected
 * fields, role restrictions) and the 404 path.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const app = createApp({ rateLimit: false });
const V = `/api/${process.env.API_VERSION || 'v1'}`;

const CREDS = {
  admin: { email: 'admin@demo.com', password: 'Admin@123' },
  agent: { email: 'agent@demo.com', password: 'Demo@123' },
  buyer: { email: 'buyer@demo.com', password: 'Demo@123' },
};

const tokens = {};

const call = (path, { method = 'GET', body, token } = {}) => {
  let req = request(app)[method.toLowerCase()](`${V}${path}`);
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (body) req = req.send(body);
  return req;
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  for (const [role, creds] of Object.entries(CREDS)) {
    const res = await call('/auth/login', { method: 'POST', body: creds });
    tokens[role] = res.body?.token || res.body?.data?.token;
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('listing', () => {
  for (const type of ['properties', 'projects', 'vendors', 'builders']) {
    it(`lists ${type} with pagination metadata`, async () => {
      const res = await call(`/admin/entities/${type}?limit=5`, { token: tokens.admin });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.pagination).toEqual(
        expect.objectContaining({ page: 1, limit: 5 }),
      );
    });
  }

  it('supports a search term', async () => {
    const all = await call('/admin/entities/vendors', { token: tokens.admin });
    const name = all.body.data[0]?.companyName;
    expect(name).toBeTruthy();

    const res = await call(`/admin/entities/vendors?q=${encodeURIComponent(name.slice(0, 6))}`, {
      token: tokens.admin,
    });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('rejects an unknown entity type with 400', async () => {
    const res = await call('/admin/entities/wombats', { token: tokens.admin });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Unknown entity type/i);
  });
});

describe('authority', () => {
  let victimId;

  beforeAll(async () => {
    // Created by the agent — the admin must be able to act on it regardless.
    const created = await call('/properties', {
      method: 'POST',
      token: tokens.agent,
      body: {
        title: 'Admin authority fixture',
        description: 'created by agent, edited by admin',
        price: 2500000,
        size: 1100,
        listingType: 'buy',
        propertyType: 'residential',
        address: {
          locality: 'Gachibowli',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500032',
        },
      },
    });
    victimId = created.body?.data?._id;
  });

  it('lets an admin edit a record they do not own', async () => {
    expect(victimId).toBeTruthy();
    const res = await call(`/admin/entities/properties/${victimId}`, {
      method: 'PUT',
      token: tokens.admin,
      body: { price: 3100000 },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.price).toBe(3100000);
  });

  it('ignores attempts to reassign ownership through the update route', async () => {
    const stranger = new mongoose.Types.ObjectId().toString();
    const res = await call(`/admin/entities/properties/${victimId}`, {
      method: 'PUT',
      token: tokens.admin,
      body: { owner: stranger, description: 'ownership must not move' },
    });
    expect(res.status).toBe(200);
    expect(String(res.body.data.owner)).not.toBe(stranger);
    expect(res.body.data.description).toBe('ownership must not move');
  });

  it('forbids a non-admin from mutating via the admin route', async () => {
    const res = await call(`/admin/entities/properties/${victimId}`, {
      method: 'PUT',
      token: tokens.agent,
      body: { price: 999 },
    });
    expect(res.status).toBe(403);
  });

  it('forbids a buyer entirely', async () => {
    const res = await call('/admin/entities/properties', { token: tokens.buyer });
    expect(res.status).toBe(403);
  });

  it('lets an admin delete a record they do not own', async () => {
    const res = await call(`/admin/entities/properties/${victimId}`, {
      method: 'DELETE',
      token: tokens.admin,
    });
    expect(res.status).toBe(200);

    const gone = await call(`/admin/entities/properties/${victimId}`, { token: tokens.admin });
    expect(gone.status).toBe(404);
  });
});

describe('missing records', () => {
  it('returns 404 for an id that does not exist', async () => {
    const ghost = new mongoose.Types.ObjectId().toString();
    const res = await call(`/admin/entities/vendors/${ghost}`, { token: tokens.admin });
    expect(res.status).toBe(404);
  });
});
