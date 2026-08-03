/**
 * Role-based access control tests.
 *
 * Asserts the negative cases that matter: a signed-in user of the wrong role
 * must be rejected, not merely un-navigated-to in the UI. Runs in-process
 * against the disposable database seeded by globalSetup.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const app = createApp({ rateLimit: false });
const V = `/api/${process.env.API_VERSION || 'v1'}`;

const CREDS = {
  buyer: { email: 'buyer@demo.com', password: 'Demo@123' },
  agent: { email: 'agent@demo.com', password: 'Demo@123' },
  admin: { email: 'admin@demo.com', password: 'Admin@123' },
  vendor: { email: 'vendor@demo.com', password: 'Demo@123' },
  builder: { email: 'builder@demo.com', password: 'Demo@123' },
};

const tokens = {};

const call = (path, { method = 'GET', body, token } = {}) => {
  let req = request(app)[method.toLowerCase()](`${V}${path}`);
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (body) req = req.send(body);
  return req;
};

const PROPERTY = {
  title: 'RBAC probe',
  description: 'should never persist',
  price: 1000000,
  size: 900,
  listingType: 'buy',
  propertyType: 'residential',
  address: {
    locality: 'Jubilee Hills',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500033',
  },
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

describe('fixtures', () => {
  it('signs in every seeded demo role', () => {
    for (const role of Object.keys(CREDS)) {
      expect(typeof tokens[role]).toBe('string');
    }
  });
});

describe('admin area', () => {
  it('rejects anonymous access with 401', async () => {
    const res = await call('/admin/dashboard');
    expect(res.status).toBe(401);
  });

  for (const role of ['buyer', 'agent', 'vendor', 'builder']) {
    it(`forbids a ${role} from reading the admin dashboard`, async () => {
      const res = await call('/admin/dashboard', { token: tokens[role] });
      expect(res.status).toBe(403);
    });
  }

  it('allows an admin through', async () => {
    const res = await call('/admin/dashboard', { token: tokens.admin });
    expect(res.status).toBe(200);
  });

  it('forbids a non-admin from deleting a user', async () => {
    const target = new mongoose.Types.ObjectId().toString();
    const res = await call(`/admin/users/${target}`, {
      method: 'DELETE',
      token: tokens.agent,
    });
    expect(res.status).toBe(403);
  });
});

describe('property creation', () => {
  it('forbids a buyer from creating a listing', async () => {
    const res = await call('/properties', {
      method: 'POST',
      token: tokens.buyer,
      body: PROPERTY,
    });
    expect(res.status).toBe(403);
  });

  it('allows an agent to create a listing', async () => {
    const res = await call('/properties', {
      method: 'POST',
      token: tokens.agent,
      body: { ...PROPERTY, title: 'RBAC agent listing' },
    });
    expect([200, 201]).toContain(res.status);

    const id = res.body?.data?._id;
    if (id) {
      await call(`/properties/${id}`, { method: 'DELETE', token: tokens.admin });
    }
  });
});

describe('project creation', () => {
  for (const role of ['buyer', 'vendor', 'agent']) {
    it(`forbids a ${role} from creating a project`, async () => {
      const res = await call('/projects', {
        method: 'POST',
        token: tokens[role],
        body: { name: 'RBAC probe project' },
      });
      expect(res.status).toBe(403);
    });
  }
});

describe('ownership', () => {
  it("forbids an agent from deleting another user's property", async () => {
    // Seeded listings belong to the demo agent; the builder must not touch them.
    const list = await call('/properties?limit=1');
    const victimId = list.body?.data?.[0]?._id;
    expect(victimId).toBeTruthy();

    const res = await call(`/properties/${victimId}`, {
      method: 'DELETE',
      token: tokens.builder,
    });
    expect([401, 403]).toContain(res.status);

    // And it must still exist.
    const still = await call(`/properties/${victimId}`);
    expect(still.status).toBe(200);
  });
});
