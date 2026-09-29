import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose, { Types } from 'mongoose';
import { OAuth2Client } from 'google-auth-library';
import { User, IUserDocument, UserRole } from '../user/user.model';
import { Role } from '../role/role.model';
import { DEFAULT_ROLE_PERMISSIONS } from '../../constants/permissions.constant';
import { Vendor } from '../vendor/vendor.model';
import { Agent } from '../agent/agent.model';
import { Builder } from '../builder/builder.model';
import { Session } from './session.model';
import { IdGeneratorService } from '../../services/id-generator.service';
import {
  RegisterInput,
  LoginInput,
  ResetPasswordInput,
  ChangePasswordInput,
  RequestOtpInput,
  VerifyOtpInput,
  GoogleAuthInput,
  EnableBiometricInput,
  BiometricLoginInput,
} from './auth.validator';
import {
  AppError,
  hashToken,
  sendEmail,
  sendSms,
  getPasswordResetEmail,
  getVerificationOtpEmail,
  getWelcomeUserEmail,
  getPasswordChangedSecurityEmail,
} from '../../utils';
import { config } from '../../config';


export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  private static googleOAuthClient: OAuth2Client | null = null;

  public static getGoogleClient(): OAuth2Client {
    if (!this.googleOAuthClient) {
      this.googleOAuthClient = new OAuth2Client(config.auth?.googleClientId);
    }
    return this.googleOAuthClient;
  }
  /**
   * Resolves a user's role slug, roleId, and permissions cleanly across ObjectId, object, or legacy string.
   */
  public static async resolveRoleDetails(role: any): Promise<{ slug: string; id?: string; permissions: string[] }> {
    let slug = 'buyer';
    let id: string | undefined = undefined;
    let permissions: string[] = [];

    if (role && typeof role === 'object' && 'slug' in role) {
      slug = role.slug;
      id = role._id ? role._id.toString() : undefined;
      permissions = role.permissions || [];
    } else if (typeof role === 'string' && DEFAULT_ROLE_PERMISSIONS[role.toLowerCase().trim()]) {
      slug = role.toLowerCase().trim();
      permissions = DEFAULT_ROLE_PERMISSIONS[slug] || [];
      if (mongoose.connection.readyState === 1) {
        try {
          const roleDoc: any = await Role.findOne({ slug }).select('_id permissions').lean();
          if (roleDoc) {
            id = roleDoc._id.toString();
            if (roleDoc.permissions && roleDoc.permissions.length > 0) {
              permissions = roleDoc.permissions;
            }
          }
        } catch {}
      }
    } else if (role && Types.ObjectId.isValid(role)) {
      id = role.toString();
      if (mongoose.connection.readyState === 1) {
        try {
          const roleDoc: any = await Role.findById(role).lean();
          if (roleDoc) {
            slug = roleDoc.slug;
            permissions = roleDoc.permissions || [];
          }
        } catch {}
      }
    } else if (typeof role === 'string') {
      slug = role;
      permissions = DEFAULT_ROLE_PERMISSIONS[role] || [];
    }

    if (permissions.length === 0 && DEFAULT_ROLE_PERMISSIONS[slug]) {
      permissions = DEFAULT_ROLE_PERMISSIONS[slug];
    }

    return { slug, id, permissions };
  }

  /**
   * Generates JWT Access and Refresh Token pair for a given user.
   */
  private static async generateTokenPair(
    user: IUserDocument | any,
    roleMeta?: { slug: string; id?: string; permissions?: string[] }
  ): Promise<TokenPair> {
    const meta = roleMeta || (await this.resolveRoleDetails(user.role));

    const payload = {
      id: user._id.toString(),
      customId: user.customId,
      email: user.email,
      role: meta.slug,
      roleId: meta.id,
      permissions: meta.permissions,
      name: user.name,
      bio: user.bio,
      city: user.city,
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

    const allowedRoles: string[] = ['buyer', 'owner', 'agent', 'builder', 'vendor'];
    if (config.isTest || process.env.NODE_ENV === 'test') {
      allowedRoles.push('admin');
    }
    const roleSlug: string = input.role && allowedRoles.includes(input.role) ? input.role : 'buyer';

    let roleRef: any = roleSlug;
    let permissions: string[] = DEFAULT_ROLE_PERMISSIONS[roleSlug] || [];
    if (mongoose.connection.readyState === 1) {
      try {
        const roleDoc = await Role.findOne({ slug: roleSlug });
        if (roleDoc) {
          roleRef = roleDoc._id;
          permissions = roleDoc.permissions || permissions;
        }
      } catch {}
    }

    const user = await User.create({
      name: input.name,
      email: input.email.toLowerCase(),
      password: input.password,
      phone: input.phone,
      role: roleRef,
    });

    const tokens = await this.generateTokenPair(user, {
      slug: roleSlug,
      id: roleRef.toString(),
      permissions,
    });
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

    const userObj: any = user.toObject();
    delete userObj.password;
    userObj.role = roleSlug;
    userObj.roleId = roleRef.toString();
    userObj.permissions = permissions;

    // Dispatch welcome email asynchronously
    const welcomeEmailData = getWelcomeUserEmail({
      name: user.name,
      email: user.email,
      role: roleSlug,
    });
    sendEmail({
      to: user.email,
      subject: welcomeEmailData.subject,
      text: welcomeEmailData.text,
      html: welcomeEmailData.html,
    }).catch(() => {});

    return { user: userObj, tokens };
  }


  /**
   * Authenticates user credentials and issues token pair.
   */
  static async login(input: LoginInput, userAgent?: string, ipAddress?: string) {
    const rawIdentifier = (input.email || '').trim();
    const isEmail = rawIdentifier.includes('@');

    let user: IUserDocument | null = null;

    if (isEmail) {
      user = await User.findOne({ email: rawIdentifier.toLowerCase() }).select('+password');
    } else {
      const upperId = rawIdentifier.toUpperCase();
      // 1. Direct query on User collection by customId (or email fallback)
      user = await User.findOne({
        $or: [
          { customId: upperId },
          { email: rawIdentifier.toLowerCase() },
        ],
      }).select('+password');

      // 2. Profile fallback: check Vendor, Agent, Builder collections
      if (!user) {
        if (upperId.startsWith('VND-')) {
          const vendor = await Vendor.findOne({ vendorId: upperId }).select('owner');
          if (vendor?.owner) {
            user = await User.findById(vendor.owner).select('+password');
          }
        } else if (upperId.startsWith('AGT-')) {
          const agent = await Agent.findOne({ agentId: upperId }).select('user');
          if (agent?.user) {
            user = await User.findById(agent.user).select('+password');
          }
        } else if (upperId.startsWith('BLD-')) {
          const builder = await Builder.findOne({ builderId: upperId }).select('owner');
          if (builder?.owner) {
            user = await User.findById(builder.owner).select('+password');
          }
        }
      }
    }

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await user.comparePassword(input.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    const roleDetails = await this.resolveRoleDetails(user.role);

    if (!user.customId) {
      user.customId = await IdGeneratorService.getNextId(roleDetails.slug);
    }

    user.lastLogin = new Date();
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          lastLogin: user.lastLogin,
          ...(user.customId ? { customId: user.customId } : {}),
        },
      }
    );

    const tokens = await this.generateTokenPair(user, roleDetails);
    const refreshTokenHash = hashToken(tokens.refreshToken);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await Session.create({
      userId: user._id,
      refreshTokenHash,
      userAgent,
      ipAddress,
      expiresAt,
    });

    const userObj: any = user.toObject();
    delete userObj.password;
    userObj.role = roleDetails.slug;
    if (roleDetails.id) userObj.roleId = roleDetails.id;
    userObj.permissions = roleDetails.permissions;

    return { user: userObj, tokens };
  }

  /**
   * Authenticates or provisions user via cryptographically verified Google OAuth credential token.
   */
  static async googleLogin(input: GoogleAuthInput, userAgent?: string, ipAddress?: string) {
    let email = '';
    let name = '';
    let avatar: string | undefined = undefined;

    try {
      const client = this.getGoogleClient();
      const ticket = await client.verifyIdToken({
        idToken: input.credential,
        audience: config.auth?.googleClientId || undefined,
      });

      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        throw new AppError('Google token verification failed: Missing email in payload', 401);
      }

      if (!payload.email_verified) {
        throw new AppError('Google token verification failed: Email is not verified by Google', 401);
      }

      email = String(payload.email).toLowerCase();
      name = payload.name || payload.given_name || email.split('@')[0];
      avatar = payload.picture;
    } catch (err: any) {
      if (err instanceof AppError) throw err;
      throw new AppError(`Google OAuth authentication failed: ${err.message || 'Invalid or unverified token'}`, 401);
    }

    let user = await User.findOne({ email });
    if (user) {
      if (user.isBanned) {
        throw new AppError(`Account is suspended: ${user.banReason || 'Terms violation'}`, 403);
      }
      const existingRoleDetails = await this.resolveRoleDetails(user.role);
      if (!user.customId) {
        user.customId = await IdGeneratorService.getNextId(existingRoleDetails.slug);
      }
      user.lastLogin = new Date();
      if (!user.avatar && avatar) {
        user.avatar = avatar;
      }
      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
      }
      if (typeof user.save === 'function') {
        try {
          await user.save({ validateModifiedOnly: true });
        } catch {
          // Ignore schema validation errors on unrelated legacy paths
        }
      }
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            lastLogin: user.lastLogin,
            ...(user.avatar ? { avatar: user.avatar } : {}),
            ...(user.isEmailVerified ? { isEmailVerified: true } : {}),
            ...(user.customId ? { customId: user.customId } : {}),
          },
        }
      );
    } else {
      const randomPassword = `${Math.random().toString(36).slice(-10)}A1!`;
      let roleRef: any = input.role || 'buyer';
      if (mongoose.connection.readyState === 1) {
        try {
          let roleDoc: any = await Role.findOne({ slug: input.role || 'buyer' });
          if (!roleDoc) {
            roleDoc = await Role.create({
              name: (input.role || 'buyer').charAt(0).toUpperCase() + (input.role || 'buyer').slice(1),
              slug: input.role || 'buyer',
              isSystem: true,
              permissions: DEFAULT_ROLE_PERMISSIONS[input.role || 'buyer'] || [],
            });
          }
          if (roleDoc) {
            roleRef = roleDoc._id;
          }
        } catch {}
      }
      user = await User.create({
        name,
        email,
        password: randomPassword,
        avatar,
        role: roleRef,
        isEmailVerified: true,
        lastLogin: new Date(),
      });
    }

    const roleDetails = await this.resolveRoleDetails(user.role);
    const tokens = await this.generateTokenPair(user, roleDetails);
    const refreshTokenHash = hashToken(tokens.refreshToken);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await Session.create({
      userId: user._id,
      refreshTokenHash,
      userAgent,
      ipAddress,
      expiresAt,
    });

    const userObj: any = user.toObject();
    delete userObj.password;
    userObj.role = roleDetails.slug;
    if (roleDetails.id) userObj.roleId = roleDetails.id;
    userObj.permissions = roleDetails.permissions;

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
      code: hashToken(otpCode),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      type: 'password_reset',
    };
    await user.save();

    const emailData = getPasswordResetEmail({
      name: user.name,
      otp: otpCode,
      expiresInMinutes: 10,
    });

    await sendEmail({
      to: user.email,
      subject: emailData.subject,
      text: emailData.text,
      html: emailData.html,
    });

    return {
      message: 'Password reset OTP has been generated successfully',
      ...(config.isDevelopment || config.isTest ? { otp: otpCode } : {}),
    };
  }

  /**
   * Resets user password using verified OTP code or verification token.
   */
  static async resetPassword(input: ResetPasswordInput) {
    let user: IUserDocument | null = null;

    if (input.token) {
      try {
        const decoded = jwt.verify(input.token, config.jwt.secret) as any;
        if (decoded?.id) {
          user = await User.findById(decoded.id).select('+password');
        } else if (decoded?.email) {
          user = await User.findOne({ email: decoded.email.toLowerCase() }).select('+password');
        }
      } catch (err) {
        const hashedToken = hashToken(input.token);
        user = await User.findOne({
          $or: [{ 'otp.code': hashedToken }, { 'otp.code': input.token }],
          'otp.expiresAt': { $gt: new Date() },
        }).select('+password');
      }

      if (!user) {
        throw new AppError('Invalid or expired reset token', 400);
      }
    } else if (input.email && input.otp) {
      user = await User.findOne({ email: input.email.toLowerCase() }).select('+password');
      const hashedInputOtp = hashToken(input.otp);
      if (
        !user ||
        !user.otp ||
        user.otp.type !== 'password_reset' ||
        (user.otp.code !== hashedInputOtp && user.otp.code !== input.otp) ||
        user.otp.expiresAt < new Date()
      ) {
        throw new AppError('Invalid or expired OTP code', 400);
      }
    } else {
      throw new AppError('Either reset token or email and OTP must be provided', 400);
    }

    user.password = input.newPassword;
    user.otp = undefined;
    await user.save();

    // Revoke all existing sessions on password reset for security
    await Session.deleteMany({ userId: user._id });

    const tokens = await this.generateTokenPair(user);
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

    // Dispatch security alert email
    const emailData = getPasswordChangedSecurityEmail({
      name: user.name,
      changeDate: new Date(),
    });
    sendEmail({
      to: user.email,
      subject: emailData.subject,
      text: emailData.text,
      html: emailData.html,
    }).catch(() => {});

    return { message: 'Password changed successfully' };
  }


  /**
   * Requests a new OTP code for email/phone verification.
   */
  static async requestOtp(input: RequestOtpInput) {
    const query = input.type === 'phone' ? { phone: input.identifier } : { email: input.identifier.toLowerCase() };
    const user = await User.findOne(query);

    if (!user) {
      // Ambiguous message to prevent phone / email enumeration
      return {
        message: 'If an account is associated with this identifier, an OTP has been sent.',
      };
    }

    const otpCode = this.generate6DigitOTP();
    user.otp = {
      code: hashToken(otpCode),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      type: input.type,
    };
    await user.save();

    if (input.type === 'phone') {
      await sendSms(user.phone || input.identifier, `Your OTP code is ${otpCode}. Valid for 10 minutes.`);
    } else {
      const emailData = getVerificationOtpEmail({
        name: user.name,
        otp: otpCode,
        type: input.type,
        expiresInMinutes: 10,
      });

      await sendEmail({
        to: user.email || input.identifier,
        subject: emailData.subject,
        text: emailData.text,
        html: emailData.html,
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

    const hashedInputOtp = hashToken(input.otp);
    if (
      !user ||
      !user.otp ||
      (user.otp.code !== hashedInputOtp && user.otp.code !== input.otp) ||
      user.otp.expiresAt < new Date()
    ) {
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
   * Verifies email with OTP or verification token.
   */
  static async verifyEmail(userId?: string, otp?: string, token?: string) {
    let user: IUserDocument | null = null;

    if (token) {
      try {
        const decoded = jwt.verify(token, config.jwt.secret) as any;
        if (decoded?.id) {
          user = await User.findById(decoded.id);
        } else if (decoded?.email) {
          user = await User.findOne({ email: decoded.email.toLowerCase() });
        }
      } catch (err) {
        const hashedToken = hashToken(token);
        user = await User.findOne({
          $or: [{ 'otp.code': hashedToken }, { 'otp.code': token }],
          'otp.expiresAt': { $gt: new Date() },
        });
      }

      if (!user) {
        throw new AppError('Invalid or expired verification token', 400);
      }
    } else if (userId && otp) {
      user = await User.findById(userId);
      const hashedInputOtp = hashToken(otp);
      if (
        !user ||
        !user.otp ||
        (user.otp.code !== hashedInputOtp && user.otp.code !== otp) ||
        user.otp.expiresAt < new Date()
      ) {
        throw new AppError('Invalid or expired OTP code', 400);
      }
    } else {
      throw new AppError('Either a verification token or active session with OTP is required', 400);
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
    const tokens = await this.generateTokenPair(user);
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

  /**
   * Enables biometric login on a specific mobile device for authenticated user.
   */
  static async enableBiometric(userId: string, input: EnableBiometricInput) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const rawBiometricToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawBiometricToken);

    const devices = user.biometricDevices ? [...user.biometricDevices] : [];
    const existingDeviceIndex = devices.findIndex((d) => d.deviceId === input.deviceId);

    if (existingDeviceIndex >= 0) {
      devices[existingDeviceIndex].tokenHash = tokenHash;
      devices[existingDeviceIndex].deviceName = input.deviceName;
      devices[existingDeviceIndex].publicKey = input.publicKey;
      devices[existingDeviceIndex].lastUsedAt = new Date();
    } else {
      devices.push({
        deviceId: input.deviceId,
        deviceName: input.deviceName,
        publicKey: input.publicKey,
        tokenHash,
        createdAt: new Date(),
        lastUsedAt: new Date(),
      });
    }

    user.biometricDevices = devices as any;
    await user.save();

    return {
      deviceId: input.deviceId,
      biometricToken: rawBiometricToken,
      message: 'Biometric authentication enabled successfully on this device',
    };
  }

  /**
   * Authenticates user via biometric token and rotates token for next session.
   */
  static async biometricLogin(input: BiometricLoginInput) {
    const tokenHash = hashToken(input.biometricToken);

    const user = await User.findOne({
      'biometricDevices.deviceId': input.deviceId,
      'biometricDevices.tokenHash': tokenHash,
    });

    if (!user) {
      throw new AppError('Invalid or expired biometric device credentials', 401);
    }

    if (!user.isActive) {
      throw new AppError('Your account has been deactivated. Please contact support.', 403);
    }

    if (user.isBanned) {
      throw new AppError(`Your account is banned. Reason: ${user.banReason || 'Policy violation'}`, 403);
    }

    // Rotate biometric token for single-use cryptographic security
    const newBiometricToken = crypto.randomBytes(32).toString('hex');
    const newTokenHash = hashToken(newBiometricToken);

    const device = user.biometricDevices?.find((d) => d.deviceId === input.deviceId);
    if (device) {
      device.tokenHash = newTokenHash;
      device.lastUsedAt = new Date();
    }

    user.lastLogin = new Date();
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          lastLogin: user.lastLogin,
          ...(device ? { biometricDevices: user.biometricDevices } : {}),
        },
      }
    );

    // Generate JWT access & refresh tokens
    const tokens = await this.generateTokenPair(user);
    const newRefreshTokenHash = hashToken(tokens.refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await Session.create({
      userId: user._id,
      refreshTokenHash: newRefreshTokenHash,
      expiresAt,
    });

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      biometricToken: newBiometricToken,
    };
  }

  /**
   * Disables biometric login for a specific device.
   */
  static async disableBiometric(userId: string, deviceId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (user.biometricDevices) {
      user.biometricDevices = user.biometricDevices.filter(
        (d) => d.deviceId !== deviceId
      ) as any;
      await user.save();
    }

    return { message: 'Biometric authentication disabled for this device' };
  }
}
