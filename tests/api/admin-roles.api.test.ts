import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Admin Granular RBAC Role Management Endpoints', () => {
  let adminToken: string;
  let staffUserId: string;
  let createdRoleId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register and promote Admin
    await request(app).post('/api/v1/auth/register').send({
      name: 'Super Admin RBAC',
      email: 'superadminrbac@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    const { User } = await import('../../src/modules/user/user.model');
    await User.updateOne({ email: 'superadminrbac@example.com' }, { role: 'admin' });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'superadminrbac@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;

    // 2. Register Staff user
    const staffRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Moderation Officer Staff',
      email: 'moderationstaff@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    staffUserId = staffRes.body.data.user.id || staffRes.body.data.user._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Role CRUD & User Assignment', () => {
    it('should create a custom admin role with granular permissions', async () => {
      const res = await request(app)
        .post('/api/v1/admin/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Listing Moderator',
          description: 'Specialized role for property approvals and KYC review',
          permissions: {
            properties: { view: true, create: true, edit: true, delete: false, verify: true },
            users: { view: true, edit: false, ban: false, verifyBadge: true },
            kyc: { view: true, approve: true, reject: true },
            moderation: { reviewQueue: true, bulkApprove: true },
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Listing Moderator');
      expect(res.body.data.slug).toBe('listing-moderator');
      expect(res.body.data.permissions.properties.verify).toBe(true);
      expect(res.body.data.permissions.kyc.approve).toBe(true);
      createdRoleId = res.body.data._id;
    });

    it('should list all custom admin roles', async () => {
      const res = await request(app)
        .get('/api/v1/admin/roles')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should get role details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/admin/roles/${createdRoleId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdRoleId);
    });

    it('should update role permissions', async () => {
      const res = await request(app)
        .put(`/api/v1/admin/roles/${createdRoleId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          description: 'Updated listing moderator role',
          permissions: {
            support: { viewTickets: true, replyTickets: true, escalateTickets: false },
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.description).toBe('Updated listing moderator role');
      expect(res.body.data.permissions.support.replyTickets).toBe(true);
    });

    it('should assign custom role to staff user', async () => {
      const res = await request(app)
        .post(`/api/v1/admin/users/${staffUserId}/assign-role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          roleId: createdRoleId,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.assignedRole.name).toBe('Listing Moderator');
      expect(res.body.data.user.role).toBe('admin');
    });

    it('should delete custom admin role', async () => {
      const res = await request(app)
        .delete(`/api/v1/admin/roles/${createdRoleId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
