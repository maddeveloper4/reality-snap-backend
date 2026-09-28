import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AuthService } from './auth.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const registerController = asyncHandler(async (req: Request, res: Response) => {
  const userAgent = req.headers['user-agent'];
  const ipAddress = req.ip;
  const { user, tokens } = await AuthService.register(req.body, userAgent, ipAddress);

  // Set httpOnly cookie for refresh token
  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 201, 'User registered successfully', {
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
});

export const loginController = asyncHandler(async (req: Request, res: Response) => {
  const userAgent = req.headers['user-agent'];
  const ipAddress = req.ip;
  const { user, tokens } = await AuthService.login(req.body, userAgent, ipAddress);

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 200, 'Login successful', {
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
});

export const googleAuthController = asyncHandler(async (req: Request, res: Response) => {
  const userAgent = req.headers['user-agent'];
  const ipAddress = req.ip;
  const { user, tokens } = await AuthService.googleLogin(req.body, userAgent, ipAddress);

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 200, 'Google authentication successful', {
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
});

export const forgotPasswordController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuthService.forgotPassword(req.body.email);
  return sendSuccess(res, 200, result.message, result.otp ? { otp: result.otp } : undefined);
});

export const resetPasswordController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuthService.resetPassword(req.body);
  if (result.tokens) {
    res.cookie('refreshToken', result.tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
  return sendSuccess(res, 200, result.message, result.tokens);
});

export const changePasswordController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const result = await AuthService.changePassword(userId, req.body);
  return sendSuccess(res, 200, result.message);
});

export const requestOtpController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuthService.requestOtp(req.body);
  return sendSuccess(res, 200, result.message, { otp: result.otp });
});

export const verifyOtpController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuthService.verifyOtp(req.body);
  return sendSuccess(res, 200, result.message);
});

export const verifyEmailController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { otp, token } = req.body;
  const result = await AuthService.verifyEmail(userId, otp, token);
  return sendSuccess(res, 200, result.message);
});

export const listSessionsController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const sessions = await AuthService.listUserSessions(userId);
  return sendSuccess(res, 200, 'User sessions retrieved successfully', sessions);
});

export const revokeSessionController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { sessionId } = req.params;
  const result = await AuthService.revokeUserSession(userId, sessionId);
  return sendSuccess(res, 200, result.message);
});

export const logoutEverywhereController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const result = await AuthService.logoutEverywhere(userId);
  res.clearCookie('refreshToken');
  return sendSuccess(res, 200, result.message);
});

export const refreshTokenController = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.body.refreshToken || req.cookies?.refreshToken;
  const tokens = await AuthService.refreshTokens(refreshToken);

  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 200, 'Tokens refreshed successfully', tokens);
});

export const logoutController = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.body.refreshToken || req.cookies?.refreshToken;
  await AuthService.logout(refreshToken);

  res.clearCookie('refreshToken');
  return sendSuccess(res, 200, 'Logout successful');
});

export const getMeController = asyncHandler(async (req: Request, res: Response) => {
  const dbUser = await mongoose.model('User').findById(req.user!.id).select('bio city').lean() as any;
  const userPayload = {
    ...req.user,
    bio: dbUser?.bio,
    city: dbUser?.city,
  };
  return sendSuccess(res, 200, 'User authenticated', { user: userPayload });
});

export const enableBiometricController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuthService.enableBiometric(req.user!.id, req.body);
  return sendSuccess(res, 200, result.message, result);
});

export const biometricLoginController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuthService.biometricLogin(req.body);

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return sendSuccess(res, 200, 'Biometric login successful', result);
});

export const disableBiometricController = asyncHandler(async (req: Request, res: Response) => {
  const result = await AuthService.disableBiometric(req.user!.id, req.body.deviceId);
  return sendSuccess(res, 200, result.message);
});
