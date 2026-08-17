import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';

describe('API: User Endpoints Supertest with Real MongoDB Container', () => {
  let buyerToken: string;
  let adminToken: string;
  let buyerUserId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Create buyer user
    const buyerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Regular Buyer',
      email: 'buyer@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerRes.body.data.accessToken;
    buyerUserId = buyerRes.body.data.user._id;

    // Create user and promote to admin role
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    const adminId = adminReg.body.data.user._id;
    await User.findByIdAndUpdate(adminId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Self-Service Endpoints', () => {
    it('GET /api/v1/users/profile - should fetch user profile', async () => {
      const response = await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.email).toBe('buyer@example.com');
    });

    it('PATCH /api/v1/users/profile - should update profile name', async () => {
      const response = await request(app)
        .patch('/api/v1/users/profile')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ name: 'Updated Buyer Name' });

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Updated Buyer Name');
    });

    it('POST & GET & DELETE /api/v1/users/addresses - address management flow', async () => {
      // Add address
      const addRes = await request(app)
        .post('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          label: 'office',
          locality: 'Banjara Hills',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500034',
        });

      expect(addRes.status).toBe(201);
      expect(addRes.body.data.label).toBe('office');
      const addressId = addRes.body.data._id;

      // Get addresses
      const getRes = await request(app)
        .get('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.length).toBeGreaterThanOrEqual(1);

      // Delete address
      const delRes = await request(app)
        .delete(`/api/v1/users/addresses/${addressId}`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(delRes.status).toBe(200);
    });

    it('PUT /api/v1/users/preferences - update user preferences', async () => {
      const response = await request(app)
        .put('/api/v1/users/preferences')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ notifications: false, currency: 'USD' });

      expect(response.status).toBe(200);
      expect(response.body.data.notifications).toBe(false);
      expect(response.body.data.currency).toBe('USD');
    });

    it('POST /api/v1/users/save-search - save search query', async () => {
      const response = await request(app)
        .post('/api/v1/users/save-search')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          title: '3BHK Hyderabad Villas',
          query: { city: 'Hyderabad', bedrooms: 3 },
        });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Staff / Admin Operations', () => {
    it('GET /api/v1/users - admin should list users', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.users.length).toBeGreaterThanOrEqual(2);
    });

    it('POST & POST /api/v1/users/:id/ban & unban - admin should ban and unban user', async () => {
      // Ban user
      const banRes = await request(app)
        .post(`/api/v1/users/${buyerUserId}/ban`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Spamming listings' });

      expect(banRes.status).toBe(200);
      expect(banRes.body.data.isBanned).toBe(true);

      // Unban user
      const unbanRes = await request(app)
        .post(`/api/v1/users/${buyerUserId}/unban`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(unbanRes.status).toBe(200);
      expect(unbanRes.body.data.isBanned).toBe(false);
    });

    it('non-admin user should get 403 Forbidden when calling admin endpoints', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(response.status).toBe(403);
    });
  });
});
