import { AuthService } from '../../src/modules/auth/auth.service';
import { User } from '../../src/modules/user/user.model';
import { Session } from '../../src/modules/auth/session.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/auth/session.model');
jest.mock('../../src/services/id-generator.service', () => ({
  IdGeneratorService: {
    getNextId: jest.fn().mockResolvedValue('BYR-10001'),
  },
}));

describe('Unit: AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should throw AppError 409 if user email already exists', async () => {
      (User.findOne as jest.Mock).mockResolvedValue({ id: '123', email: 'test@example.com' });

      await expect(
        AuthService.register({
          name: 'Test User',
          email: 'test@example.com',
          password: 'Password123!',
          role: 'buyer',
        })
      ).rejects.toThrow(AppError);

      expect(User.findOne).toHaveBeenCalledWith({ email: 'test@example.com' });
    });

    it('should create user and session successfully if email is not taken', async () => {
      const fakeUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Test User',
        email: 'new@example.com',
        role: 'buyer',
        toObject: jest.fn().mockReturnValue({
          _id: '507f1f77bcf86cd799439011',
          name: 'Test User',
          email: 'new@example.com',
          role: 'buyer',
        }),
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (User.create as jest.Mock).mockResolvedValue(fakeUser);
      (Session.create as jest.Mock).mockResolvedValue({ _id: 'session123' });

      const result = await AuthService.register({
        name: 'Test User',
        email: 'new@example.com',
        password: 'Password123!',
        role: 'buyer',
      });

      expect(User.findOne).toHaveBeenCalledWith({ email: 'new@example.com' });
      expect(User.create).toHaveBeenCalled();
      expect(Session.create).toHaveBeenCalled();
      expect(result.tokens).toHaveProperty('accessToken');
      expect(result.tokens).toHaveProperty('refreshToken');
    });
  });

  describe('login', () => {
    it('should throw AppError 401 if user is not found by email', async () => {
      const selectMock = jest.fn().mockResolvedValue(null);
      (User.findOne as jest.Mock).mockReturnValue({ select: selectMock });

      await expect(
        AuthService.login({ email: 'notfound@example.com', password: 'Password123!' })
      ).rejects.toThrow(AppError);
    });

    it('should successfully login via email with valid password', async () => {
      const fakeUser: any = {
        _id: '650000000000000000000001',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'buyer',
        customId: 'BYR-10001',
        comparePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({
          _id: '650000000000000000000001',
          name: 'John Doe',
          email: 'john@example.com',
          role: 'buyer',
          customId: 'BYR-10001',
        }),
      };
      const selectMock = jest.fn().mockResolvedValue(fakeUser);
      (User.findOne as jest.Mock).mockReturnValue({ select: selectMock });
      (Session.create as jest.Mock).mockResolvedValue({} as any);

      const result = await AuthService.login({ email: 'john@example.com', password: 'Password123!' });
      expect(result).toHaveProperty('tokens');
      expect(result.user.customId).toBe('BYR-10001');
      expect(fakeUser.comparePassword).toHaveBeenCalledWith('Password123!');
    });

    it('should successfully login via custom role ID (e.g. VND-1001)', async () => {
      const fakeVendorUser: any = {
        _id: '650000000000000000000002',
        name: 'Demo Vendor',
        email: 'vendor@mailinator.com',
        role: 'vendor',
        customId: 'VND-1001',
        comparePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({
          _id: '650000000000000000000002',
          name: 'Demo Vendor',
          email: 'vendor@mailinator.com',
          role: 'vendor',
          customId: 'VND-1001',
        }),
      };
      const selectMock = jest.fn().mockResolvedValue(fakeVendorUser);
      (User.findOne as jest.Mock).mockReturnValue({ select: selectMock });
      (Session.create as jest.Mock).mockResolvedValue({} as any);

      const result = await AuthService.login({ email: 'VND-1001', password: 'Demo@123' });
      expect(User.findOne).toHaveBeenCalledWith({
        $or: [{ customId: 'VND-1001' }, { email: 'vnd-1001' }],
      });
      expect(result.tokens).toHaveProperty('accessToken');
      expect(result.user.customId).toBe('VND-1001');
    });

    it('should normalize lowercase custom role ID to uppercase during login (e.g. vnd-1001)', async () => {
      const fakeVendorUser: any = {
        _id: '650000000000000000000002',
        name: 'Demo Vendor',
        email: 'vendor@mailinator.com',
        role: 'vendor',
        customId: 'VND-1001',
        comparePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({
          _id: '650000000000000000000002',
          name: 'Demo Vendor',
          email: 'vendor@mailinator.com',
          role: 'vendor',
          customId: 'VND-1001',
        }),
      };
      const selectMock = jest.fn().mockResolvedValue(fakeVendorUser);
      (User.findOne as jest.Mock).mockReturnValue({ select: selectMock });
      (Session.create as jest.Mock).mockResolvedValue({} as any);

      await AuthService.login({ email: 'vnd-1001', password: 'Demo@123' });
      expect(User.findOne).toHaveBeenCalledWith({
        $or: [{ customId: 'VND-1001' }, { email: 'vnd-1001' }],
      });
    });

    it('should throw 401 if password does not match for custom role ID', async () => {
      const fakeVendorUser: any = {
        _id: '650000000000000000000002',
        name: 'Demo Vendor',
        email: 'vendor@mailinator.com',
        role: 'vendor',
        customId: 'VND-1001',
        comparePassword: jest.fn().mockResolvedValue(false),
      };
      const selectMock = jest.fn().mockResolvedValue(fakeVendorUser);
      (User.findOne as jest.Mock).mockReturnValue({ select: selectMock });

      await expect(
        AuthService.login({ email: 'VND-1001', password: 'WrongPassword' })
      ).rejects.toThrow(AppError);
    });
  });

  describe('forgotPassword (MED-01 SHA-256 OTP Hashing)', () => {
    it('should return ambiguous message if email does not exist', async () => {
      (User.findOne as jest.Mock).mockResolvedValue(null);

      const result = await AuthService.forgotPassword('nonexistent@example.com');
      expect(result.message).toContain('If that email address exists');
    });

    it('should generate OTP and save a 64-char SHA-256 hash on user rather than plaintext', async () => {
      const fakeUser: any = {
        name: 'User',
        email: 'user@example.com',
        save: jest.fn().mockResolvedValue(true),
      };
      (User.findOne as jest.Mock).mockResolvedValue(fakeUser);

      const result = await AuthService.forgotPassword('user@example.com');
      expect(fakeUser.save).toHaveBeenCalled();
      expect(result.otp).toBeDefined();
      expect(fakeUser.otp.code).toHaveLength(64);
      expect(fakeUser.otp.code).not.toBe(result.otp);
    });
  });

  describe('resetPassword (MED-01 SHA-256 OTP Verification)', () => {
    it('should successfully reset password when plaintext OTP matches SHA-256 hash in DB', async () => {
      const { hashToken } = require('../../src/utils');
      const validPlainOtp = '654321';
      const hashedOtp = hashToken(validPlainOtp);

      const fakeUser: any = {
        _id: '507f1f77bcf86cd799439011',
        name: 'User',
        email: 'user@example.com',
        role: 'buyer',
        otp: {
          code: hashedOtp,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          type: 'password_reset',
        },
        save: jest.fn().mockResolvedValue(true),
      };

      const selectMock = jest.fn().mockResolvedValue(fakeUser);
      (User.findOne as jest.Mock).mockReturnValue({ select: selectMock });
      (Session.deleteMany as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      const result = await AuthService.resetPassword({
        email: 'user@example.com',
        otp: validPlainOtp,
        newPassword: 'NewPassword123!',
      });

      expect(result.message).toContain('Password has been reset successfully');
      expect(fakeUser.password).toBe('NewPassword123!');
      expect(fakeUser.otp).toBeUndefined();
      expect(fakeUser.save).toHaveBeenCalled();
      expect(Session.deleteMany).toHaveBeenCalledWith({ userId: fakeUser._id });
    });

    it('should throw error if OTP is invalid or expired', async () => {
      const selectMock = jest.fn().mockResolvedValue(null);
      (User.findOne as jest.Mock).mockReturnValue({ select: selectMock });

      await expect(
        AuthService.resetPassword({
          email: 'user@example.com',
          otp: '123456',
          newPassword: 'NewPassword123!',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('requestOtp & verifyOtp (MED-01 & MED-04 User Enumeration Hardening)', () => {
    it('should return ambiguous message when requesting OTP for non-existent account', async () => {
      (User.findOne as jest.Mock).mockResolvedValue(null);

      const result = await AuthService.requestOtp({
        identifier: 'unknown@example.com',
        type: 'email',
      });

      expect(result.message).toContain('If an account is associated with this identifier');
    });

    it('should store SHA-256 hashed OTP on request and verify successfully with plaintext input', async () => {
      const { hashToken } = require('../../src/utils');
      const fakeUser: any = {
        name: 'User',
        email: 'verify@example.com',
        save: jest.fn().mockResolvedValue(true),
      };
      (User.findOne as jest.Mock).mockResolvedValue(fakeUser);

      const reqResult = await AuthService.requestOtp({
        identifier: 'verify@example.com',
        type: 'email',
      });

      expect(reqResult.otp).toBeDefined();
      expect(fakeUser.otp.code).toHaveLength(64);
      expect(fakeUser.otp.code).toBe(hashToken(reqResult.otp));

      // Now verify using verifyOtp
      const verifyResult = await AuthService.verifyOtp({
        identifier: 'verify@example.com',
        otp: reqResult.otp!,
        type: 'email',
      });

      expect(verifyResult.message).toBe('Verification successful');
      expect(fakeUser.isEmailVerified).toBe(true);
      expect(fakeUser.otp).toBeUndefined();
    });
  });

  describe('changePassword', () => {
    it('should throw error if current password does not match', async () => {
      const fakeUser = {
        comparePassword: jest.fn().mockResolvedValue(false),
      };
      const selectMock = jest.fn().mockResolvedValue(fakeUser);
      (User.findById as jest.Mock).mockReturnValue({ select: selectMock });

      await expect(
        AuthService.changePassword('user123', {
          currentPassword: 'WrongPassword',
          newPassword: 'NewPassword123!',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('session management', () => {
    it('should delete all sessions on logoutEverywhere', async () => {
      (Session.deleteMany as jest.Mock).mockResolvedValue({ deletedCount: 3 });

      const result = await AuthService.logoutEverywhere('user123');
      expect(Session.deleteMany).toHaveBeenCalledWith({ userId: 'user123' });
      expect(result.message).toContain('Logged out from all sessions');
    });

    it('should throw error if session to revoke is not found', async () => {
      (Session.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 0 });

      await expect(AuthService.revokeUserSession('user123', 'sess123')).rejects.toThrow(AppError);
    });
  });

  describe('googleLogin (CRIT-02 Cryptographic Verification)', () => {
    it('should authenticate existing user with valid verified Google ID token', async () => {
      const mockPayload = {
        email: 'googleuser@example.com',
        email_verified: true,
        name: 'Google User',
        picture: 'https://lh3.googleusercontent.com/avatar.jpg',
      };

      const mockGoogleClient = {
        verifyIdToken: jest.fn().mockResolvedValue({
          getPayload: () => mockPayload,
        }),
      };
      jest.spyOn(AuthService, 'getGoogleClient').mockReturnValue(mockGoogleClient as any);

      const fakeExistingUser: any = {
        _id: '507f1f77bcf86cd799439012',
        email: 'googleuser@example.com',
        name: 'Google User',
        role: 'buyer',
        isEmailVerified: true,
        save: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({
          _id: '507f1f77bcf86cd799439012',
          email: 'googleuser@example.com',
          name: 'Google User',
          role: 'buyer',
        }),
      };

      (User.findOne as jest.Mock).mockResolvedValue(fakeExistingUser);
      (Session.create as jest.Mock).mockResolvedValue({ _id: 'sessionGoogle123' });

      const result = await AuthService.googleLogin({
        credential: 'valid-google-id-token-header.payload.signature',
      });

      expect(mockGoogleClient.verifyIdToken).toHaveBeenCalledWith(
        expect.objectContaining({
          idToken: 'valid-google-id-token-header.payload.signature',
        })
      );
      expect(result.tokens).toHaveProperty('accessToken');
      expect(result.tokens).toHaveProperty('refreshToken');
      expect(fakeExistingUser.save).toHaveBeenCalled();
    });

    it('should provision new user when verified Google token belongs to new account', async () => {
      const mockPayload = {
        email: 'newgoogleuser@example.com',
        email_verified: true,
        name: 'New Google User',
        picture: 'https://lh3.googleusercontent.com/new.jpg',
      };

      const mockGoogleClient = {
        verifyIdToken: jest.fn().mockResolvedValue({
          getPayload: () => mockPayload,
        }),
      };
      jest.spyOn(AuthService, 'getGoogleClient').mockReturnValue(mockGoogleClient as any);

      const createdUser: any = {
        _id: '507f1f77bcf86cd799439099',
        email: 'newgoogleuser@example.com',
        name: 'New Google User',
        role: 'agent',
        toObject: jest.fn().mockReturnValue({
          _id: '507f1f77bcf86cd799439099',
          email: 'newgoogleuser@example.com',
          name: 'New Google User',
          role: 'agent',
        }),
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (User.create as jest.Mock).mockResolvedValue(createdUser);
      (Session.create as jest.Mock).mockResolvedValue({ _id: 'sessionNewGoogle' });

      const result = await AuthService.googleLogin({
        credential: 'valid-new-user-token',
        role: 'agent',
      });

      expect(User.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'newgoogleuser@example.com',
          name: 'New Google User',
          role: 'agent',
          isEmailVerified: true,
        })
      );
      expect(result.tokens).toHaveProperty('accessToken');
    });

    it('should reject invalid/forged Google token with 401 when verifyIdToken fails', async () => {
      const mockGoogleClient = {
        verifyIdToken: jest.fn().mockRejectedValue(new Error('Invalid token signature')),
      };
      jest.spyOn(AuthService, 'getGoogleClient').mockReturnValue(mockGoogleClient as any);

      await expect(
        AuthService.googleLogin({
          credential: 'forged.unsigned.token',
        })
      ).rejects.toThrow(AppError);
    });

    it('should reject Google token with 401 when email_verified is false', async () => {
      const mockPayload = {
        email: 'unverified@example.com',
        email_verified: false,
        name: 'Unverified User',
      };

      const mockGoogleClient = {
        verifyIdToken: jest.fn().mockResolvedValue({
          getPayload: () => mockPayload,
        }),
      };
      jest.spyOn(AuthService, 'getGoogleClient').mockReturnValue(mockGoogleClient as any);

      await expect(
        AuthService.googleLogin({
          credential: 'token-with-unverified-email',
        })
      ).rejects.toThrow(new AppError('Google token verification failed: Email is not verified by Google', 401));
    });
  });
});
