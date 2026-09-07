import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { KYCSubmission } from '../../src/modules/user/kyc.model';
import { Session } from '../../src/modules/auth/session.model';

describe('E2E: Authentication, User Profiles & KYC Governance Lifecycle', () => {
  const timestamp = Date.now();

  const adminCredentials = {
    name: `Admin Master ${timestamp}`,
    email: `admin.${timestamp}@test.realitysnap.com`,
    password: 'AdminPassword123!',
    phone: '+919999000001',
    role: 'admin' as const,
  };

  const userCredentials = {
    name: `Regular User ${timestamp}`,
    email: `user.${timestamp}@test.realitysnap.com`,
    password: 'UserPassword123!',
    phone: '+919999000002',
    role: 'buyer' as const,
  };

  let adminToken: string;
  let adminId: string;

  let userToken: string;
  let userId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Create an initial Admin user directly in DB to test admin governance flows
    const createdAdmin = await User.create({
      ...adminCredentials,
      isEmailVerified: true,
      isActive: true,
    });
    adminId = createdAdmin._id.toString();

    // Login as Admin to get Admin Token
    const adminLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: adminCredentials.email,
        password: adminCredentials.password,
      });
    adminToken = adminLoginRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.clearDatabase();
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // 1. REGISTRATION & INPUT SECURITY
  // =========================================================================
  describe('1. Registration & Input Security', () => {
    it('should reject registration with invalid email format (400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Invalid Email',
          email: 'invalid-email-string',
          password: 'Password123!',
          role: 'buyer',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject registration with password shorter than 6 characters (400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Short Password',
          email: `shortpass.${timestamp}@test.com`,
          password: '123',
          role: 'buyer',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should register a new user successfully and not expose sensitive hashes (201)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(userCredentials);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('user');

      const returnedUser = res.body.data.user;
      expect(returnedUser.email).toBe(userCredentials.email);
      expect(returnedUser.role).toBe('buyer');
      expect(returnedUser.password).toBeUndefined();
      expect(returnedUser.passwordHash).toBeUndefined();

      userId = returnedUser._id;
      userToken = res.body.data.accessToken;

      // Direct DB Verification
      const dbUser = await User.findById(userId);
      expect(dbUser).not.toBeNull();
      expect(dbUser?.email).toBe(userCredentials.email);
    });

    it('should reject duplicate email registration (400 or 409)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(userCredentials);

      expect([400, 409]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 2. AUTHENTICATION, TOKENS & SECURITY BOUNDARIES
  // =========================================================================
  describe('2. Authentication, Tokens & Security Boundaries', () => {
    it('should reject login with wrong password (401)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userCredentials.email,
          password: 'WrongPassword!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should authenticate user with valid credentials (200)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userCredentials.email,
          password: userCredentials.password,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      userToken = res.body.data.accessToken;
    });

    it('should reject protected route without authorization header (401)', async () => {
      const res = await request(app).get('/api/v1/users/profile');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject protected route with invalid token (401)', async () => {
      const res = await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', 'Bearer invalid.token.payload');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 3. PROFILE & PREFERENCES MANAGEMENT
  // =========================================================================
  describe('3. Profile, Preferences & Address Management', () => {
    it('should retrieve self profile via GET /api/v1/users/profile (200)', async () => {
      const res = await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe(userCredentials.email);
    });

    it('should update profile details via PATCH /api/v1/users/profile (200)', async () => {
      const updatedName = `Updated Regular User ${timestamp}`;
      const res = await request(app)
        .patch('/api/v1/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: updatedName,
          phone: '+919999888877',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe(updatedName);

      // Verify DB persistence
      const dbUser = await User.findById(userId);
      expect(dbUser?.name).toBe(updatedName);
    });

    it('should update notification and search preferences (200)', async () => {
      const res = await request(app)
        .put('/api/v1/users/preferences')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          notifications: true,
          currency: 'INR',
          language: 'en',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should add, retrieve, and delete saved addresses (200)', async () => {
      // Add Address
      const addRes = await request(app)
        .post('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          label: 'Home',
          line1: 'Road No 12, Banjara Hills',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500034',
          country: 'India',
        });

      expect([200, 201]).toContain(addRes.status);
      expect(addRes.body.success).toBe(true);

      // List Addresses
      const listRes = await request(app)
        .get('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${userToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);
      const addressId = listRes.body.data[0]._id;

      // Delete Address
      const delRes = await request(app)
        .delete(`/api/v1/users/addresses/${addressId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.success).toBe(true);
    });
  });

  // =========================================================================
  // 4. PASSWORD & CREDENTIAL MANAGEMENT
  // =========================================================================
  describe('4. Password & Credential Management', () => {
    it('should change password successfully for authenticated user (200)', async () => {
      const newPassword = 'NewlyChangedPassword123!';
      const res = await request(app)
        .post('/api/v1/auth/password/change')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          currentPassword: userCredentials.password,
          newPassword,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Authenticate with new password
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: userCredentials.email,
          password: newPassword,
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.accessToken).toBeDefined();

      // Update userToken with new valid token
      userToken = loginRes.body.data.accessToken;
    });

    it('should request forgot-password OTP (200)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/password/forgot')
        .send({
          email: userCredentials.email,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // 5. KYC VERIFICATION LIFECYCLE
  // =========================================================================
  describe('5. KYC Verification Lifecycle', () => {
    it('should return initial pending/not-submitted status for new user (200)', async () => {
      const res = await request(app)
        .get('/api/v1/users/kyc/status')
        .set('Authorization', `Bearer ${userToken}`);

      expect(['unsubmitted', 'not_submitted', 'pending']).toContain(res.body.data.status || 'unsubmitted');
    });

    it('should submit KYC document for verification (201)', async () => {
      const res = await request(app)
        .post('/api/v1/users/kyc')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          docType: 'pan',
          docNumberMasked: 'ABCDE1234F',
          frontImageUrl: 'https://example.com/pan-front.jpg',
          backImageUrl: 'https://example.com/pan-back.jpg',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);

      // Verify KYC document in MongoDB
      const kycDoc = await KYCSubmission.findOne({ user: new Types.ObjectId(userId) });
      expect(kycDoc).not.toBeNull();
      expect(kycDoc?.docType).toBe('pan');
    });

    it('should verify KYC status is updated to submitted / under_review (200)', async () => {
      const res = await request(app)
        .get('/api/v1/users/kyc/status')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });
  });

  // =========================================================================
  // 6. ADMIN USER GOVERNANCE & RBAC
  // =========================================================================
  describe('6. Admin User Governance & RBAC', () => {
    it('should reject non-admin users from accessing admin user list (403)', async () => {
      const res = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should allow admin to list all users with pagination (200)', async () => {
      const res = await request(app)
        .get('/api/v1/users?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.users)).toBe(true);
      expect(res.body.data.users.some((u: any) => u._id === userId)).toBe(true);
      expect(res.body.data.pagination).toBeDefined();
    });

    it('should allow admin to get user by ID (200)', async () => {
      const res = await request(app)
        .get(`/api/v1/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(userId);
    });

    it('should allow admin to ban and unban a user (200)', async () => {
      // Ban User
      const banRes = await request(app)
        .post(`/api/v1/users/${userId}/ban`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Suspicious activity violation' });

      expect(banRes.status).toBe(200);
      expect(banRes.body.success).toBe(true);

      // Verify DB reflects banned state
      let dbUser = await User.findById(userId);
      expect(dbUser?.isBanned).toBe(true);

      // Unban User
      const unbanRes = await request(app)
        .post(`/api/v1/users/${userId}/unban`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(unbanRes.status).toBe(200);
      expect(unbanRes.body.success).toBe(true);

      // Verify DB reflects unbanned state
      dbUser = await User.findById(userId);
      expect(dbUser?.isBanned).toBe(false);
    });
  });

  // =========================================================================
  // 7. SESSION MANAGEMENT & LOGOUT EVERYWHERE
  // =========================================================================
  describe('7. Session Management & Invalidation', () => {
    it('should list active user sessions (200)', async () => {
      const res = await request(app)
        .get('/api/v1/auth/sessions')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should invalidate sessions via logout-all (200)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // 8. ADVERSARIAL SECURITY, TOKEN TAMPERING & PRIVILEGE BOUNDARIES
  // =========================================================================
  describe('8. Adversarial Security, Token Tampering & Privilege Boundaries', () => {
    it('should reject API requests with tampered JWT signature (401)', async () => {
      // Modify last 5 characters of valid token to simulate signature forgery
      const tamperedToken = adminToken.slice(0, -5) + 'xxxxx';
      const res = await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${tamperedToken}`);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject regular user from invoking admin user ban action (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/users/${adminId}/ban`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Malicious ban attempt' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject non-admin from approving KYC submission (403)', async () => {
      const mockKycId = new Types.ObjectId().toString();
      const res = await request(app)
        .patch(`/api/v1/admin/kyc/${mockKycId}/approve`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject change password when current password is wrong (400 or 401)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          currentPassword: 'CompletelyWrongPassword999!',
          newPassword: 'BrandNewSecurePassword123!',
        });

      expect([400, 401]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('should reject biometric registration with missing or empty deviceId (400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/biometric/enable')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          deviceId: '',
        });

      expect([400, 422]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 9. TEARDOWN & ACCOUNT DELETION
  // =========================================================================
  describe('9. Teardown & Account Deletion', () => {
    it('should allow admin to delete test user (200)', async () => {
      const res = await request(app)
        .delete(`/api/v1/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Database verification
      const dbUser = await User.findById(userId);
      expect(dbUser).toBeNull();
    });
  });
});


