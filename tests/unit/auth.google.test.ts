import { AuthService } from '../../src/modules/auth/auth.service';
import { User } from '../../src/modules/user/user.model';
import { Session } from '../../src/modules/auth/session.model';
import jwt from 'jsonwebtoken';

jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/auth/session.model');

describe('Unit: AuthService.googleLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.spyOn(AuthService, 'getGoogleClient').mockReturnValue({
      verifyIdToken: jest.fn().mockImplementation(async ({ idToken }) => {
        const decoded: any = jwt.decode(idToken);
        return {
          getPayload: () => ({
            email: decoded?.email || 'existing.google@example.com',
            email_verified: true,
            name: decoded?.name || 'Google User',
            picture: decoded?.picture || 'https://cdn.example.com/avatar.jpg',
          }),
        };
      }),
    } as any);
  });

  it('should authenticate existing user via Google credential', async () => {
    const fakeToken = jwt.sign(
      { email: 'existing.google@example.com', name: 'Google User', picture: 'https://cdn.example.com/avatar.jpg' },
      'mock_secret'
    );

    const mockUser: any = {
      _id: '507f1f77bcf86cd799439011',
      email: 'existing.google@example.com',
      name: 'Google User',
      role: 'buyer',
      isBanned: false,
      save: jest.fn().mockResolvedValue(true),
      toObject: jest.fn().mockReturnValue({
        _id: '507f1f77bcf86cd799439011',
        email: 'existing.google@example.com',
        name: 'Google User',
        role: 'buyer',
      }),
    };

    (User.findOne as jest.Mock).mockResolvedValue(mockUser);
    (Session.create as jest.Mock).mockResolvedValue(true);

    const result = await AuthService.googleLogin({ credential: fakeToken });

    expect(result).toHaveProperty('user');
    expect(result).toHaveProperty('tokens');
    expect(result.user.email).toBe('existing.google@example.com');
    expect(mockUser.save).toHaveBeenCalled();
  });

  it('should auto-provision new buyer user if account does not exist', async () => {
    const fakeToken = jwt.sign(
      { email: 'new.google@example.com', name: 'New Google User', picture: 'https://cdn.example.com/new.jpg' },
      'mock_secret'
    );

    const mockNewUser: any = {
      _id: '507f1f77bcf86cd799439099',
      email: 'new.google@example.com',
      name: 'New Google User',
      role: 'buyer',
      toObject: jest.fn().mockReturnValue({
        _id: '507f1f77bcf86cd799439099',
        email: 'new.google@example.com',
        name: 'New Google User',
        role: 'buyer',
      }),
    };

    (User.findOne as jest.Mock).mockResolvedValue(null);
    (User.create as jest.Mock).mockResolvedValue(mockNewUser);
    (Session.create as jest.Mock).mockResolvedValue(true);

    const result = await AuthService.googleLogin({ credential: fakeToken });

    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'new.google@example.com',
        name: 'New Google User',
        role: 'buyer',
        isEmailVerified: true,
      })
    );
    expect(result.tokens).toHaveProperty('accessToken');
    expect(result.tokens).toHaveProperty('refreshToken');
  });
});
