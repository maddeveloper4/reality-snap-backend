import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Mobile Biometric Authentication & Session Refresh Endpoints', () => {
  let token: string;
  const testDeviceId = 'iphone-15-pro-test-id';

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Biometric Test User',
      email: 'biometricuser@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    token = regRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Full Biometric Authentication Lifecycle', () => {
    let biometricToken: string;
    let nextBiometricToken: string;

    it('should enable biometric authentication on device for authenticated user', async () => {
      const res = await request(app)
        .post('/api/v1/auth/biometric/enable')
        .set('Authorization', `Bearer ${token}`)
        .send({
          deviceId: testDeviceId,
          deviceName: "Tester's iPhone 15 Pro",
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.deviceId).toBe(testDeviceId);
      expect(res.body.data.biometricToken).toBeDefined();

      biometricToken = res.body.data.biometricToken;
    });

    it('should login via biometric credentials and issue fresh tokens + rotated biometric token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/biometric/login')
        .send({
          deviceId: testDeviceId,
          biometricToken,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.biometricToken).toBeDefined();
      expect(res.body.data.user.email).toBe('biometricuser@example.com');

      nextBiometricToken = res.body.data.biometricToken;
      expect(nextBiometricToken).not.toEqual(biometricToken); // Rotated token
    });

    it('should reject reused previous biometric token (replay protection)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/biometric/login')
        .send({
          deviceId: testDeviceId,
          biometricToken, // Old consumed token
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should login successfully with newly rotated biometric token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/biometric/login')
        .send({
          deviceId: testDeviceId,
          biometricToken: nextBiometricToken,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
    });

    it('should disable biometric authentication for the device', async () => {
      const res = await request(app)
        .post('/api/v1/auth/biometric/disable')
        .set('Authorization', `Bearer ${token}`)
        .send({
          deviceId: testDeviceId,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should reject biometric login after device has been disabled', async () => {
      const res = await request(app)
        .post('/api/v1/auth/biometric/login')
        .send({
          deviceId: testDeviceId,
          biometricToken: nextBiometricToken,
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
