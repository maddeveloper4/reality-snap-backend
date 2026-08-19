import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Lead Outbound Webhooks & CRM Export Endpoints', () => {
  let agentToken: string;
  let webhookId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'CRM Agent Pro',
      email: 'crmagent@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agentToken = res.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Outbound Webhook Lifecycle', () => {
    it('should register an outbound CRM webhook endpoint', async () => {
      const res = await request(app)
        .post('/api/v1/leads/webhooks')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          targetUrl: 'https://hooks.zapier.com/hooks/catch/123456/realitysnap',
          events: ['lead.created', 'lead.status_updated'],
          provider: 'zapier',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.targetUrl).toBe('https://hooks.zapier.com/hooks/catch/123456/realitysnap');
      expect(res.body.data.secretKey).toBeDefined();
      expect(res.body.data.provider).toBe('zapier');

      webhookId = res.body.data._id;
    });

    it('should list all configured webhooks for authenticated agent', async () => {
      const res = await request(app)
        .get('/api/v1/leads/webhooks')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]._id).toBe(webhookId);
    });

    it('should trigger a test ping to verify HMAC signature generation', async () => {
      const res = await request(app)
        .post(`/api/v1/leads/webhooks/${webhookId}/test`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.signature).toMatch(/^sha256=[a-f0-9]{64}$/);
      expect(res.body.data.targetUrl).toBe('https://hooks.zapier.com/hooks/catch/123456/realitysnap');
    });

    it('should delete a configured webhook endpoint', async () => {
      const res = await request(app)
        .delete(`/api/v1/leads/webhooks/${webhookId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const listRes = await request(app)
        .get('/api/v1/leads/webhooks')
        .set('Authorization', `Bearer ${agentToken}`);
      expect(listRes.body.data).toHaveLength(0);
    });
  });
});
