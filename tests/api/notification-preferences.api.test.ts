import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Notification Preferences & Digest Settings Endpoints', () => {
  let userToken: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Notification User Pro',
      email: 'notifuserpro@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    userToken = res.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Preferences Lifecycle', () => {
    it('should retrieve default notification preferences', async () => {
      const res = await request(app)
        .get('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.channels.push).toBe(true);
      expect(res.body.data.channels.email).toBe(true);
      expect(res.body.data.channels.whatsapp).toBe(false);
      expect(res.body.data.frequency).toBe('instant');
    });

    it('should update multi-channel toggles and digest frequency', async () => {
      const res = await request(app)
        .put('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          channels: {
            whatsapp: true,
            email: false,
          },
          frequency: 'daily',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.channels.whatsapp).toBe(true);
      expect(res.body.data.channels.email).toBe(false);
      expect(res.body.data.frequency).toBe('daily');
    });

    it('should persist updated preferences on subsequent query', async () => {
      const res = await request(app)
        .get('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.channels.whatsapp).toBe(true);
      expect(res.body.data.frequency).toBe('daily');
    });

    it('should reject invalid frequency', async () => {
      const res = await request(app)
        .put('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          frequency: 'invalid_frequency',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });
});
