import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Admin Operations Supertest with Real MongoDB Container', () => {
  let adminToken: string;
  let regularToken: string;
  let propertyId: string;
  let userIdToVerify: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Register admin user
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'System Admin',
      email: 'sysadmin@example.com',
      password: 'Password123!',
      role: 'agent',
    });

    const adminUserId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    // Login after promoting role to get token with admin role
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'sysadmin@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;

    // Register regular user
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Regular Agent',
      email: 'regagent@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    regularToken = regRes.body.data.accessToken;
    userIdToVerify = regRes.body.data.user._id || regRes.body.data.user.id;

    // Create property listing with valid full schema
    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${regularToken}`)
      .send({
        title: 'Pending Verification Villa',
        description: 'Luxurious 4BHK villa awaiting staff moderation.',
        price: 35000000,
        listingType: 'sale',
        propertyType: 'villa',
        address: {
          locality: 'Banjara Hills',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        features: {
          areaSqFt: 3800,
        },
      });

    if (propRes.body && propRes.body.data) {
      propertyId = propRes.body.data._id || propRes.body.data.id;
    }
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('GET /api/v1/admin/dashboard-stats - fetch aggregate stats', async () => {
    const response = await request(app)
      .get('/api/v1/admin/dashboard-stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.totalUsers).toBeGreaterThanOrEqual(2);
  });

  it('GET /api/v1/admin/moderation-queue - list unverified properties', async () => {
    const response = await request(app)
      .get('/api/v1/admin/moderation-queue')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('PATCH /api/v1/admin/properties/:propertyId/verify - verify property', async () => {
    if (!propertyId) return;
    const response = await request(app)
      .patch(`/api/v1/admin/properties/${propertyId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isVerified: true });

    expect(response.status).toBe(200);
    expect(response.body.data.isVerified).toBe(true);
  });

  it('PUT /api/v1/admin/users/:userId/verify-badge - toggle user verification badge', async () => {
    const response = await request(app)
      .put(`/api/v1/admin/users/${userIdToVerify}/verify-badge`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.isEmailVerified).toBe(true);
  });

  it('POST /api/v1/admin/bulk-approve - mass approve properties', async () => {
    if (!propertyId) return;
    const response = await request(app)
      .post('/api/v1/admin/bulk-approve')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ propertyIds: [propertyId] });

    expect(response.status).toBe(200);
    expect(response.body.message).toContain('approved successfully');
  });

  it('GET /api/v1/admin/export - export user data', async () => {
    const response = await request(app)
      .get('/api/v1/admin/export?type=users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('GET /api/v1/admin/export?type=newsletter_subscribers - export newsletter subscribers', async () => {
    const response = await request(app)
      .get('/api/v1/admin/export?type=newsletter_subscribers')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('GET /api/v1/admin/export?type=audit_logs - export audit logs', async () => {
    const response = await request(app)
      .get('/api/v1/admin/export?type=audit_logs')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('GET /api/v1/admin/export?type=invalid_type - returns 400 for unsupported type', async () => {
    const response = await request(app)
      .get('/api/v1/admin/export?type=invalid_type')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('Unsupported export entity type');
  });

  it('GET /api/v1/admin/subscriptions - fetch all platform subscriptions', async () => {
    const response = await request(app)
      .get('/api/v1/admin/subscriptions')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });
});
