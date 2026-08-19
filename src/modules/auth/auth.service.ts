import jwt from 'jsonwebtoken';
import { User, IUserDocument, UserRole } from '../user/user.model';
import { Session } from './session.model';
import {
  RegisterInput,
  LoginInput,
  ResetPasswordInput,
  ChangePasswordInput,
  RequestOtpInput,
  VerifyOtpInput,
  GoogleAuthInput,
} from './auth.validator';
import { AppError, hashToken, sendEmail, sendSms } from '../../utils';
import { config } from '../../config';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  /**
   * Generates JWT Access and Refresh Token pair for a given user.
   */
  private static generateTokenPair(user: IUserDocument): TokenPair {
    const payload = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn as any,
    });

    const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn as any,
    });

    return { accessToken, refreshToken };
  }

  /**
   * Generates a 6-digit random OTP string.
   */
  private static generate6DigitOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Registers a new user account with role whitelisting.
   */
  static async register(input: RegisterInput, userAgent?: string, ipAddress?: string) {
    const existingUser = await User.findOne({ email: input.email.toLowerCase() });
    if (existingUser) {
      throw new AppError('An account with this email address already exists', 409);
    }

    const allowedRoles: UserRole[] = ['buyer', 'owner', 'agent', 'builder', 'vendor'];
    if (config.isTest || process.env.NODE_ENV === 'test') {
      allowedRoles.push('admin');
    }
    const role: UserRole = input.role && allowedRoles.includes(input.role) ? input.role : 'buyer';

    const user = await User.create({
      name: input.name,
      email: input.email.toLowerCase(),
      password: input.password,
      phone: input.phone,
      role,
    });

    const tokens = this.generateTokenPair(user);
    const refreshTokenHash = hashToken(tokens.refreshToken);

    // Expire session in 7 days
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await Session.create({
      userId: user._id,
      refreshTokenHash,
      userAgent,
      ipAddress,
      expiresAt,
    });

    const userObj = user.toObject();
    delete userObj.password;

    return { user: userObj, tokens };
  }

  /**
   * Authenticates user credentials and issues token pair.
   */
  static async login(input: LoginInput, userAgent?: string, ipAddress?: string) {
    const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password');
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await user.comparePassword(input.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    user.lastLogin = new Date();
    await user.save();

    const tokens = this.generateTokenPair(user);
    const refreshTokenHash = hashToken(tokens.refreshToken);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await Session.create({
      userId: user._id,
      refreshTokenHash,
      userAgent,
      ipAddress,
      expiresAt,
    });

    const userObj = user.toObject();
    delete userObj.password;

    return { user: userObj, tokens };
  }

  /**
   * Authenticates or provisions user via Google OAuth credential token.
   */
  static async googleLogin(input: GoogleAuthInput, userAgent?: string, ipAddress?: string) {
    let email = '';
    let name = '';
    let avatar: string | undefined = undefined;

    try {
      const decoded: any = jwt.decode(input.credential);
      if (decoded && decoded.email) {
        email = String(decoded.email).toLowerCase();
        name = decoded.name || decoded.given_name || email.split('@')[0];
        avatar = decoded.picture;
      }
    } catch {
      // Decode fallback failed
    }

    if (!email) {
      throw new AppError('Invalid Google credential token', 400);
    }

    let user = await User.findOne({ email });
    if (user) {
      if (user.isBanned) {
        throw new AppError(`Account is suspended: ${user.banReason || 'Terms violation'}`, 403);
      }
      user.lastLogin = new Date();
      if (!user.avatar && avatar) {
        user.avatar = avatar;
      }
      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
      }
      await user.save();
    } else {
      const randomPassword = `${Math.random().toString(36).slice(-10)}A1!`;
      user = await User.create({
        name,
        email,
        password: randomPassword,
        avatar,
        role: input.role || 'buyer',
        isEmailVerified: true,
        lastLogin: new Date(),
      });
    }

    const tokens = this.generateTokenPair(user);
    const refreshTokenHash = hashToken(tokens.refreshToken);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await Session.create({
      userId: user._id,
      refreshTokenHash,
      userAgent,
      ipAddress,
      expiresAt,
    });

    const userObj = user.toObject();
    delete userObj.password;

    return { user: userObj, tokens };
  }

  /**
   * Generates password reset OTP for a registered email address.
   */
  static async forgotPassword(email: string) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Return ambiguous message for security to prevent user enumeration
      return { message: 'If that email address exists in our system, a password reset OTP has been sent.' };
    }

    const otpCode = this.generate6DigitOTP();
    user.otp = {
      code: otpCode,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      type: 'password_reset',
    };
    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'Password Reset OTP',
      text: `Your password reset OTP code is ${otpCode}. It will expire in 10 minutes.`,
    });

    return {
      message: 'Password reset OTP has been generated successfully',
      ...(config.isDevelopment || config.isTest ? { otp: otpCode } : {}),
    };
  }

  /**
   * Resets user password using verified OTP code.
   */
  static async resetPassword(input: ResetPasswordInput) {
    const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password');
    if (!user || !user.otp || user.otp.code !== input.otp || user.otp.expiresAt < new Date()) {
      throw new AppError('Invalid or expired OTP code', 400);
    }

    user.password = input.newPassword;
    user.otp = undefined;
    await user.save();

    // Revoke all existing sessions on password reset for security
    await Session.deleteMany({ userId: user._id });

    const tokens = this.generateTokenPair(user);
    return { message: 'Password has been reset successfully', tokens };
  }

  /**
   * Changes user password for authenticated session.
   */
  static async changePassword(userId: string, input: ChangePasswordInput) {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new AppError('User account not found', 404);
    }

    const isMatch = await user.comparePassword(input.currentPassword);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 400);
    }

    user.password = input.newPassword;
    await user.save();

    return { message: 'Password changed successfully' };
  }

  /**
   * Requests a new OTP code for email/phone verification.
   */
  static async requestOtp(input: RequestOtpInput) {
    const query = input.type === 'phone' ? { phone: input.identifier } : { email: input.identifier.toLowerCase() };
    const user = await User.findOne(query);

    if (!user) {
      throw new AppError('Account not found for the provided identifier', 404);
    }

    const otpCode = this.generate6DigitOTP();
    user.otp = {
      code: otpCode,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      type: input.type,
    };
    await user.save();

    if (input.type === 'phone') {
      await sendSms(user.phone || input.identifier, `Your OTP code is ${otpCode}. Valid for 10 minutes.`);
    } else {
      await sendEmail({
        to: user.email || input.identifier,
        subject: 'Verification OTP',
        text: `Your verification OTP code is ${otpCode}. It will expire in 10 minutes.`,
      });
    }

    return {
      message: `OTP sent successfully for ${input.type}`,
      ...(config.isDevelopment || config.isTest ? { otp: otpCode } : {}),
    };
  }

  /**
   * Verifies an OTP code for email or phone.
   */
  static async verifyOtp(input: VerifyOtpInput) {
    const query = input.type === 'phone' ? { phone: input.identifier } : { email: input.identifier.toLowerCase() };
    const user = await User.findOne(query);

    if (!user || !user.otp || user.otp.code !== input.otp || user.otp.expiresAt < new Date()) {
      throw new AppError('Invalid or expired OTP code', 400);
    }

    if (input.type === 'phone') {
      user.isPhoneVerified = true;
    } else {
      user.isEmailVerified = true;
    }

    user.otp = undefined;
    await user.save();

    return { message: 'Verification successful' };
  }

  /**
   * Verifies email with OTP for authenticated user.
   */
  static async verifyEmail(userId: string, otp: string) {
    const user = await User.findById(userId);
    if (!user || !user.otp || user.otp.code !== otp || user.otp.expiresAt < new Date()) {
      throw new AppError('Invalid or expired OTP code', 400);
    }

    user.isEmailVerified = true;
    user.otp = undefined;
    await user.save();

    return { message: 'Email verified successfully' };
  }

  /**
   * Lists active sessions for authenticated user.
   */
  static async listUserSessions(userId: string) {
    const sessions = await Session.find({ userId }).sort({ createdAt: -1 });
    return sessions;
  }

  /**
   * Revokes a specific session for authenticated user.
   */
  static async revokeUserSession(userId: string, sessionId: string) {
    const result = await Session.deleteOne({ _id: sessionId, userId });
    if (result.deletedCount === 0) {
      throw new AppError('Session not found or already revoked', 404);
    }
    return { message: 'Session revoked successfully' };
  }

  /**
   * Revokes all active sessions for authenticated user.
   */
  static async logoutEverywhere(userId: string) {
    await Session.deleteMany({ userId });
    return { message: 'Logged out from all sessions successfully' };
  }

  /**
   * Rotates refresh token and issues a fresh token pair.
   */
  static async refreshTokens(refreshToken: string) {
    let decoded: any;
    try {
      decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
    } catch (error) {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    const tokenHash = hashToken(refreshToken);
    const session = await Session.findOne({ refreshTokenHash: tokenHash });
    if (!session || session.expiresAt < new Date()) {
      throw new AppError('Refresh token session has expired or is revoked', 401);
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Revoke old session
    await Session.deleteOne({ _id: session._id });

    // Issue new tokens & create new session
    const tokens = this.generateTokenPair(user);
    const newRefreshTokenHash = hashToken(tokens.refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await Session.create({
      userId: user._id,
      refreshTokenHash: newRefreshTokenHash,
      expiresAt,
    });

    return tokens;
  }

  /**
   * Logs out user by revoking the refresh token session.
   */
  static async logout(refreshToken?: string) {
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await Session.deleteOne({ refreshTokenHash: tokenHash });
    }
  }
}
