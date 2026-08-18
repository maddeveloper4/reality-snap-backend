import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Newsletter Subscriptions Supertest with Real MongoDB Container', () => {
  let adminToken: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Admin User',
      email: 'newsletteradmin@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = regRes.body.data.user._id || regRes.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'newsletteradmin@example.com',
      password: 'Password123!',
    });
    adminToken = loginRes.body.data.accessToken || loginRes.body.data.tokens?.accessToken;
  }, 120000);



  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/newsletter/subscribe - subscribe email to magazine newsletter', async () => {
    const response = await request(app).post('/api/v1/newsletter/subscribe').send({
      email: 'subscriber@example.com',
      preferences: ['magazine', 'auctions'],
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.email).toBe('subscriber@example.com');
    expect(response.body.data.status).toBe('subscribed');
  });

  it('POST /api/v1/newsletter/unsubscribe - unsubscribe email from magazine newsletter', async () => {
    const response = await request(app).post('/api/v1/newsletter/unsubscribe').send({
      email: 'subscriber@example.com',
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('unsubscribed');
  });

  it('GET /api/v1/newsletter/subscribers - admin view list of subscribers', async () => {
    const response = await request(app)
      .get('/api/v1/newsletter/subscribers')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });
});
