import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Session } from '../../src/modules/auth/session.model';

describe('Integration: User Model & Session with Real MongoDB Container', () => {
  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  afterEach(async () => {
    await TestMongoContainer.clearDatabase();
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create and save user with hashed password in real MongoDB container', async () => {
    const userData = {
      name: 'Integration User',
      email: 'integration@example.com',
      password: 'PlainPassword123!',
      role: 'buyer' as const,
    };

    const user = await User.create(userData);

    expect(user._id).toBeDefined();
    expect(user.email).toBe('integration@example.com');
    expect(user.password).not.toBe('PlainPassword123!');

    const isMatch = await user.comparePassword('PlainPassword123!');
    expect(isMatch).toBe(true);

    const wrongMatch = await user.comparePassword('WrongPassword');
    expect(wrongMatch).toBe(false);
  });

  it('should enforce unique index constraint on email field', async () => {
    const userData = {
      name: 'User One',
      email: 'duplicate@example.com',
      password: 'Password123!',
      role: 'buyer' as const,
    };

    await User.create(userData);
    await User.syncIndexes();

    await expect(
      User.create({
        ...userData,
        name: 'User Two',
      })
    ).rejects.toThrow();
  });

  it('should store and clear OTP field on user document', async () => {
    const user = await User.create({
      name: 'OTP User',
      email: 'otp@example.com',
      password: 'Password123!',
      role: 'buyer',
    });

    user.otp = {
      code: '654321',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      type: 'password_reset',
    };
    await user.save();

    const fetchedUser = await User.findById(user._id);
    expect(fetchedUser?.otp?.code).toBe('654321');
    expect(fetchedUser?.otp?.type).toBe('password_reset');

    fetchedUser!.otp = undefined;
    await fetchedUser!.save();

    const clearedUser = await User.findById(user._id);
    expect(clearedUser?.otp?.code).toBeUndefined();
  });

  it('should create, query, and delete user sessions in database', async () => {
    const user = await User.create({
      name: 'Session User',
      email: 'session@example.com',
      password: 'Password123!',
      role: 'buyer',
    });

    const session = await Session.create({
      userId: user._id,
      refreshTokenHash: 'hash123456',
      userAgent: 'JestTestRunner',
      ipAddress: '127.0.0.1',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    expect(session._id).toBeDefined();

    const userSessions = await Session.find({ userId: user._id });
    expect(userSessions.length).toBe(1);

    await Session.deleteMany({ userId: user._id });
    const remainingSessions = await Session.find({ userId: user._id });
    expect(remainingSessions.length).toBe(0);
  });
});
