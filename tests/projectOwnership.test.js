/**
 * Project creation + ownership.
 *
 * The RBAC suite covers *role* boundaries and passed while a hole sat
 * underneath it: `authorize('builder','admin')` let ANY builder edit or delete
 * ANY other builder's project, because ownership was never checked. These tests
 * lock that shut, plus the two other defects found alongside it:
 *   - `createProject` never set the required `builder` field, so creation was
 *     impossible from a client that can't know its own Builder profile id;
 *   - `Project` hit the same 2dsphere trap as `Property` when saved without
 *     coordinates.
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

const NEW_PROJECT = {
  name: 'Ownership Suite Towers',
  description: 'created by the ownership suite',
  propertyType: 'residential',
  address: {
    locality: 'Kokapet',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500075',
  },
  priceRange: { min: 5000000, max: 9000000 },
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  for (const [role, creds] of Object.entries({
    builder: { email: 'builder@demo.com', password: 'Demo@123' },
    admin: { email: 'admin@demo.com', password: 'Admin@123' },
    agent: { email: 'agent@demo.com', password: 'Demo@123' },
  })) {
    const res = await call('/auth/login', { method: 'POST', body: creds });
    tokens[role] = res.body?.token || res.body?.data?.token;
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('creation', () => {
  let created;

  it('resolves the builder from the caller and saves without coordinates', async () => {
    const res = await call('/projects', {
      method: 'POST',
      token: tokens.builder,
      body: NEW_PROJECT,
    });
    expect([200, 201]).toContain(res.status);

    created = res.body?.data;
    expect(created?._id).toBeTruthy();
    // The client never sent `builder`; the controller must supply it.
    expect(created.builder).toBeTruthy();
  });

  it('surfaces the new project on /projects/my-projects', async () => {
    const res = await call('/projects/my-projects', { token: tokens.builder });
    expect(res.status).toBe(200);
    expect(res.body.data.some((p) => p._id === created._id)).toBe(true);
  });

  it('lets the owner edit it', async () => {
    const res = await call(`/projects/${created._id}`, {
      method: 'PUT',
      token: tokens.builder,
      body: { description: 'edited by owner' },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe('edited by owner');
  });

  afterAll(async () => {
    if (created?._id) {
      await call(`/projects/${created._id}`, { method: 'DELETE', token: tokens.admin });
    }
  });
});

describe('ownership enforcement', () => {
  let foreignId;

  beforeAll(async () => {
    // Create as the demo builder, then reassign the project to a builder
    // profile that isn't theirs — the seed only has one builder user, so this
    // is the deterministic way to model "someone else's project".
    const res = await call('/projects', {
      method: 'POST',
      token: tokens.builder,
      body: { ...NEW_PROJECT, name: 'Foreign Owner Towers' },
    });
    foreignId = res.body?.data?._id;

    await mongoose.connection
      .collection('projects')
      .updateOne(
        { _id: new mongoose.Types.ObjectId(foreignId) },
        { $set: { builder: new mongoose.Types.ObjectId() } },
      );
  });

  it("refuses an edit to another builder's project", async () => {
    const res = await call(`/projects/${foreignId}`, {
      method: 'PUT',
      token: tokens.builder,
      body: { description: 'should not apply' },
    });
    expect(res.status).toBe(403);
  });

  it("refuses a delete of another builder's project", async () => {
    const res = await call(`/projects/${foreignId}`, {
      method: 'DELETE',
      token: tokens.builder,
    });
    expect(res.status).toBe(403);

    // And it must still exist.
    const still = await call(`/projects/${foreignId}`);
    expect(still.status).toBe(200);
  });

  it('still allows an admin to act on it', async () => {
    const res = await call(`/projects/${foreignId}`, {
      method: 'PUT',
      token: tokens.admin,
      body: { description: 'admin override' },
    });
    expect(res.status).toBe(200);
  });

  it('does not let an update reassign ownership', async () => {
    const stranger = new mongoose.Types.ObjectId().toString();

    // Read the stored value straight from Mongo: the public endpoint populates
    // `builder`, which yields null for a profile id that has no Builder doc.
    const projects = mongoose.connection.collection('projects');
    const before = await projects.findOne({ _id: new mongoose.Types.ObjectId(foreignId) });
    const owner = String(before.builder);

    const res = await call(`/projects/${foreignId}`, {
      method: 'PUT',
      token: tokens.admin,
      body: { builder: stranger, description: 'ownership must not move' },
    });
    expect(res.status).toBe(200);

    const after = await projects.findOne({ _id: new mongoose.Types.ObjectId(foreignId) });
    expect(String(after.builder)).toBe(owner);
    expect(String(after.builder)).not.toBe(stranger);
    expect(after.description).toBe('ownership must not move');
  });

  it('forbids a non-builder role outright', async () => {
    const res = await call('/projects', {
      method: 'POST',
      token: tokens.agent,
      body: NEW_PROJECT,
    });
    expect(res.status).toBe(403);
  });

  afterAll(async () => {
    if (foreignId) {
      await call(`/projects/${foreignId}`, { method: 'DELETE', token: tokens.admin });
    }
  });
});
