import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Builder Endpoints Supertest with Real MongoDB Container', () => {
  let builderToken: string;
  let adminToken: string;
  let buyerToken: string;
  let builderId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Create Builder user
    const builderReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Builder Owner',
      email: 'builder.owner@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    builderToken = builderReg.body.data.accessToken || builderReg.body.data.tokens?.accessToken;

    // 2. Create Buyer user
    const buyerReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Regular Buyer',
      email: 'buyer.builder@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerReg.body.data.accessToken || buyerReg.body.data.tokens?.accessToken;

    // 3. Create Admin user
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Admin User',
      email: 'admin.builder@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    const adminId = adminReg.body.data.user._id;
    await User.findByIdAndUpdate(adminId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin.builder@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken || adminLogin.body.data.tokens?.accessToken;
  }, 120000);


  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/builders - create builder profile', async () => {
    const response = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Sobha Developers',
        description: 'Leading luxury real estate builder.',
        city: 'Bangalore',
        establishedYear: 1995,
        website: 'https://sobha.example.com',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe('Sobha Developers');
    expect(response.body.data.slug).toContain('sobha-developers');
    builderId = response.body.data._id;
  });

  it('GET /api/v1/builders - list builders directory', async () => {
    const response = await request(app).get('/api/v1/builders');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/builders/:id - get builder details', async () => {
    const response = await request(app).get(`/api/v1/builders/${builderId}`);
    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('Sobha Developers');
  });

  it('PATCH /api/v1/builders/:id - update builder profile', async () => {
    const response = await request(app)
      .patch(`/api/v1/builders/${builderId}`)
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        description: 'Leading premium and luxury real estate builder in South India.',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.description).toContain('South India');
  });

  it('PATCH /api/v1/builders/:id/verify - admin can verify builder badge', async () => {
    const response = await request(app)
      .patch(`/api/v1/builders/${builderId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isVerified: true });

    expect(response.status).toBe(200);
    expect(response.body.data.isVerified).toBe(true);
  });

  it('PATCH /api/v1/builders/:id/verify - non-admin rejected with 403', async () => {
    const response = await request(app)
      .patch(`/api/v1/builders/${builderId}/verify`)
      .set('Authorization', `Bearer ${builderToken}`)
      .send({ isVerified: true });

    expect(response.status).toBe(403);
  });

  it('DELETE /api/v1/builders/:id - non-owner rejected with 403', async () => {
    const response = await request(app)
      .delete(`/api/v1/builders/${builderId}`)
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(response.status).toBe(403);
  });

  it('DELETE /api/v1/builders/:id - builder owner can delete profile', async () => {
    const response = await request(app)
      .delete(`/api/v1/builders/${builderId}`)
      .set('Authorization', `Bearer ${builderToken}`);

    expect(response.status).toBe(200);
  });
});
