import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Support Tickets Supertest with Real MongoDB Container', () => {
  let userToken: string;
  let adminToken: string;
  let ticketId: string;
  let ticketMongoId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const userRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Customer Support User',
      email: 'supportuser@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    userToken = userRes.body.data.accessToken || userRes.body.data.tokens?.accessToken;

    const adminRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Admin Support Agent',
      email: 'supportadmin@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = adminRes.body.data.user._id || adminRes.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'supportadmin@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken || adminLogin.body.data.tokens?.accessToken;
  }, 120000);


  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/support/tickets - create support ticket', async () => {
    const response = await request(app)
      .post('/api/v1/support/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Customer Support User',
        email: 'supportuser@example.com',
        subject: 'Issue with property booking',
        category: 'property',
        priority: 'high',
        message: 'I am unable to submit bid for the auction property.',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.ticketId).toBeDefined();
    ticketId = response.body.data.ticketId;
    ticketMongoId = response.body.data._id || response.body.data.id;
  });

  it('GET /api/v1/support/tickets/my-tickets - fetch user tickets', async () => {
    const response = await request(app)
      .get('/api/v1/support/tickets/my-tickets')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/v1/support/tickets/:id/reply - admin reply to ticket', async () => {
    const response = await request(app)
      .post(`/api/v1/support/tickets/${ticketId}/reply`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        message: 'Thank you for reaching out. We are investigating your auction bid issue.',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.responses.length).toBeGreaterThanOrEqual(1);
    expect(response.body.data.status).toBe('in_progress');
  });

  it('PATCH /api/v1/support/tickets/:id/status - reject unauthorized regular user with 403', async () => {
    const response = await request(app)
      .patch(`/api/v1/support/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        status: 'closed',
      });

    expect(response.status).toBe(403);
  });

  it('PATCH /api/v1/support/tickets/:id/status - allow admin to update ticket status', async () => {
    const response = await request(app)
      .patch(`/api/v1/support/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'resolved',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('resolved');
  });

  it('GET /api/v1/support/admin/tickets - admin list all tickets with safe regex search', async () => {
    const response = await request(app)
      .get('/api/v1/support/admin/tickets')
      .query({ search: 'auction.*(issue)+?^$' })
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });
});

