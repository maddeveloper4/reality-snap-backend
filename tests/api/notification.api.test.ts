import request from 'supertest';
import app from '../../src/app';
import { Notification } from '../../src/modules/notification/notification.model';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Notification Endpoints Supertest with Real MongoDB Container', () => {
  let userToken: string;
  let userId: string;
  let notificationId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Notification Test User',
      email: 'notif.api.test@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    userToken = regRes.body.data.accessToken;
    const user = await User.findOne({ email: 'notif.api.test@example.com' });
    userId = user!._id.toString();

    // Create notifications for this user
    const n1 = await Notification.create({
      user: userId,
      title: 'Welcome to Reality-Snap',
      message: 'Explore prime properties today!',
      type: 'system',
      isRead: false,
    });
    notificationId = n1._id.toString();

    await Notification.create({
      user: userId,
      title: 'Auction Scheduled',
      message: 'New auction in your area.',
      type: 'auction',
      isRead: false,
    });
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('GET /api/v1/notifications', () => {
    it('should list notifications for authenticated user', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(2);
    });
  });

  describe('PATCH /api/v1/notifications/:id/read', () => {
    it('should mark single notification as read', async () => {
      const res = await request(app)
        .patch(`/api/v1/notifications/${notificationId}/read`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const notif = await Notification.findById(notificationId);
      expect(notif?.isRead).toBe(true);
    });
  });

  describe('PATCH /api/v1/notifications/read-all', () => {
    it('should mark all notifications as read for user', async () => {
      const res = await request(app)
        .patch('/api/v1/notifications/read-all')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
      expect(unreadCount).toBe(0);
    });
  });

  describe('Notification Preferences API', () => {
    it('should fetch and update notification preferences', async () => {
      const getRes = await request(app)
        .get('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.success).toBe(true);
      expect(getRes.body.data.channels).toBeDefined();

      const putRes = await request(app)
        .put('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          channels: { email: false, whatsapp: true },
          frequency: 'daily',
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.success).toBe(true);
      expect(putRes.body.data.channels.email).toBe(false);
      expect(putRes.body.data.channels.whatsapp).toBe(true);
      expect(putRes.body.data.frequency).toBe('daily');
    });
  });

  describe('Device Push Token API', () => {
    it('should register and remove FCM push tokens', async () => {
      const regRes = await request(app)
        .post('/api/v1/notifications/push-token')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          token: 'fcm_device_token_abc_123',
          platform: 'android',
        });

      expect(regRes.status).toBe(200);
      expect(regRes.body.success).toBe(true);

      const userAfterReg = await User.findById(userId);
      expect(userAfterReg?.deviceTokens?.some((dt) => dt.token === 'fcm_device_token_abc_123')).toBe(true);

      const delRes = await request(app)
        .delete('/api/v1/notifications/push-token')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          token: 'fcm_device_token_abc_123',
        });

      expect(delRes.status).toBe(200);
      expect(delRes.body.success).toBe(true);

      const userAfterDel = await User.findById(userId);
      expect(userAfterDel?.deviceTokens?.some((dt) => dt.token === 'fcm_device_token_abc_123')).toBe(false);
    });
  });

  describe('DELETE /api/v1/notifications/:id', () => {
    it('should delete a notification', async () => {
      const res = await request(app)
        .delete(`/api/v1/notifications/${notificationId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const exists = await Notification.findById(notificationId);
      expect(exists).toBeNull();
    });
  });
});
