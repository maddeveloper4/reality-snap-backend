import request from 'supertest';
import app from '../../src/app';
import jwt from 'jsonwebtoken';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { AuthService } from '../../src/modules/auth/auth.service';

describe('API: Auth Endpoints Supertest with Real MongoDB Container', () => {
  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  afterEach(async () => {
    await TestMongoContainer.clearDatabase();
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/auth/register & login', () => {
    it('should register a new user and return user object with accessToken', async () => {
      const payload = {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
        phone: '+1234567890',
        role: 'buyer',
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(payload);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toBeDefined();
      expect(response.body.data.user.email).toBe('jane@example.com');
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
    });

    it('should return 400 validation error if email is invalid', async () => {
      const payload = {
        name: 'Invalid Email',
        email: 'not-an-email',
        password: 'Password123!',
        role: 'buyer',
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(payload);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should login registered user with valid credentials', async () => {
      await request(app).post('/api/v1/auth/register').send({
        name: 'John Smith',
        email: 'john@example.com',
        password: 'SecurePassword123!',
        role: 'buyer',
      });

      const response = await request(app).post('/api/v1/auth/login').send({
        email: 'john@example.com',
        password: 'SecurePassword123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('john@example.com');
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
    });

    it('should return 401 error for invalid credentials', async () => {
      const response = await request(app).post('/api/v1/auth/login').send({
        email: 'nonexistent@example.com',
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Password Lifecycle: Forgot, Reset & Change Password', () => {
    it('should process forgot-password and reset-password flow', async () => {
      // 1. Register user
      await request(app).post('/api/v1/auth/register').send({
        name: 'Reset Test',
        email: 'reset@example.com',
        password: 'OldPassword123!',
        role: 'buyer',
      });

      // 2. Request forgot-password OTP
      const forgotRes = await request(app).post('/api/v1/auth/password/forgot').send({
        email: 'reset@example.com',
      });

      expect(forgotRes.status).toBe(200);
      expect(forgotRes.body.data.otp).toBeDefined();
      const otp = forgotRes.body.data.otp;

      // 3. Reset password using OTP
      const resetRes = await request(app).post('/api/v1/auth/password/reset').send({
        email: 'reset@example.com',
        otp,
        newPassword: 'BrandNewPassword123!',
      });

      expect(resetRes.status).toBe(200);
      expect(resetRes.body.success).toBe(true);

      // 4. Verify login with NEW password
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: 'reset@example.com',
        password: 'BrandNewPassword123!',
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
    });

    it('should change password for authenticated user', async () => {
      // Register and get token
      const regRes = await request(app).post('/api/v1/auth/register').send({
        name: 'Change Test',
        email: 'change@example.com',
        password: 'OriginalPassword123!',
        role: 'buyer',
      });

      const token = regRes.body.data.accessToken;

      // Change password
      const changeRes = await request(app)
        .post('/api/v1/auth/password/change')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: 'OriginalPassword123!',
          newPassword: 'UpdatedPassword123!',
        });

      expect(changeRes.status).toBe(200);
      expect(changeRes.body.success).toBe(true);

      // Verify login with updated password
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: 'change@example.com',
        password: 'UpdatedPassword123!',
      });

      expect(loginRes.status).toBe(200);
    });
  });

  describe('OTP & Verification endpoints', () => {
    it('should request and verify OTP for email', async () => {
      await request(app).post('/api/v1/auth/register').send({
        name: 'OTP API User',
        email: 'verify@example.com',
        password: 'Password123!',
        role: 'buyer',
      });

      const reqOtpRes = await request(app).post('/api/v1/auth/otp/request').send({
        identifier: 'verify@example.com',
        type: 'email',
      });

      expect(reqOtpRes.status).toBe(200);
      const otp = reqOtpRes.body.data.otp;

      const verifyRes = await request(app).post('/api/v1/auth/otp/verify').send({
        identifier: 'verify@example.com',
        otp,
        type: 'email',
      });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.success).toBe(true);
    });
  });

  describe('Session Management endpoints', () => {
    it('should list sessions and allow logout-all for authenticated user', async () => {
      const regRes = await request(app).post('/api/v1/auth/register').send({
        name: 'Session API User',
        email: 'sessions@example.com',
        password: 'Password123!',
        role: 'buyer',
      });

      const token = regRes.body.data.accessToken;

      const listRes = await request(app)
        .get('/api/v1/auth/sessions')
        .set('Authorization', `Bearer ${token}`);

      expect(listRes.status).toBe(200);
      expect(Array.isArray(listRes.body.data)).toBe(true);
      expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);

      const logoutAllRes = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Authorization', `Bearer ${token}`);

      expect(logoutAllRes.status).toBe(200);

      const listAfterRes = await request(app)
        .get('/api/v1/auth/sessions')
        .set('Authorization', `Bearer ${token}`);

      expect(listAfterRes.body.data.length).toBe(0);
    });
  });

  describe('POST /api/v1/auth/google', () => {
    it('should authenticate user with valid Google credential token', async () => {
      const mockClient = {
        verifyIdToken: jest.fn().mockResolvedValue({
          getPayload: () => ({
            email: 'google.supertest@example.com',
            email_verified: true,
            name: 'Google Supertest User',
            picture: 'https://cdn.example.com/p.jpg',
          }),
        }),
      };
      jest.spyOn(AuthService, 'getGoogleClient').mockReturnValue(mockClient as any);

      const response = await request(app)
        .post('/api/v1/auth/google')
        .send({ credential: 'mock.verified.google.jwt.token' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('google.supertest@example.com');
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
    });
  });
});
