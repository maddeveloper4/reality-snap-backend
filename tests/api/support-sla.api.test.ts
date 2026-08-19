import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Support Ticket SLA Breach & Escalation Endpoints', () => {
  let userToken: string;
  let adminToken: string;
  let ticketId: string;
  let mongoTicketId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Register User
    const userRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Support SLA User',
      email: 'supportslauser@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    userToken = userRes.body.data.accessToken;

    // Register Admin
    await request(app).post('/api/v1/auth/register').send({
      name: 'Support Admin SLA',
      email: 'supportadminsla@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    const { User } = await import('../../src/modules/user/user.model');
    await User.updateOne({ email: 'supportadminsla@example.com' }, { role: 'admin' });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'supportadminsla@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;

    // Create a Support Ticket
    const ticketRes = await request(app)
      .post('/api/v1/support/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Support SLA User',
        email: 'supportslauser@example.com',
        subject: 'Escalation Test Subject',
        category: 'technical',
        priority: 'medium',
        message: 'This is a technical support ticket to verify SLA breach and escalation.',
      });

    ticketId = ticketRes.body.data.ticketId;
    mongoTicketId = ticketRes.body.data._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('SLA Tracking and Priority Escalation', () => {
    it('should compute slaDueAt on ticket creation', async () => {
      const res = await request(app)
        .get(`/api/v1/support/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slaDueAt).toBeDefined();
      expect(res.body.data.isEscalated).toBe(false);
      expect(res.body.data.escalationLevel).toBe(0);
    });

    it('should escalate ticket priority and record timeline note', async () => {
      const res = await request(app)
        .post(`/api/v1/support/tickets/${mongoTicketId}/escalate`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          reason: 'Critical billing discrepancy unresolved after standard turnaround.',
          level: 1,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isEscalated).toBe(true);
      expect(res.body.data.priority).toBe('urgent');
      expect(res.body.data.escalationLevel).toBe(1);
      expect(res.body.data.escalationReason).toBe(
        'Critical billing discrepancy unresolved after standard turnaround.'
      );
      expect(res.body.data.responses.length).toBeGreaterThanOrEqual(1);
    });

    it('should fetch SLA breached tickets queue for admin', async () => {
      const res = await request(app)
        .get('/api/v1/support/admin/tickets/sla-breached')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });
});
