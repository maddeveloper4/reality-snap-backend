import { Router } from 'express';
import {
  registerController,
  loginController,
  googleAuthController,
  forgotPasswordController,
  resetPasswordController,
  changePasswordController,
  requestOtpController,
  verifyOtpController,
  verifyEmailController,
  listSessionsController,
  revokeSessionController,
  logoutEverywhereController,
  refreshTokenController,
  logoutController,
  getMeController,
  enableBiometricController,
  biometricLoginController,
  disableBiometricController,
} from './auth.controller';
import { updateProfileController } from '../user/user.controller';
import { updateProfileSchema } from '../user/user.validator';
import { validateRequest, authRateLimiter, otpRateLimiter, authenticate, optionalAuth } from '../../middlewares';
import {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  requestOtpSchema,
  verifyOtpSchema,
  verifyEmailSchema,
  refreshTokenSchema,
  enableBiometricSchema,
  biometricLoginSchema,
  disableBiometricSchema,
} from './auth.validator';

const router = Router();

// --- Public Endpoints (Rate Limited) ---
router.post(
  '/register',
  authRateLimiter,
  validateRequest({ body: registerSchema }),
  registerController
);

router.post(
  '/login',
  authRateLimiter,
  validateRequest({ body: loginSchema }),
  loginController
);

router.post(
  '/biometric/login',
  authRateLimiter,
  validateRequest({ body: biometricLoginSchema }),
  biometricLoginController
);

router.post(
  '/google',
  authRateLimiter,
  validateRequest({ body: googleAuthSchema }),
  googleAuthController
);

router.post(
  '/password/forgot',
  authRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPasswordController
);

// Alias: /auth/forgot-password
router.post(
  '/forgot-password',
  authRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPasswordController
);

router.post(
  '/password/reset',
  authRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  resetPasswordController
);

// Alias: /auth/reset-password
router.post(
  '/reset-password',
  authRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  resetPasswordController
);

router.post(
  '/otp/request',
  otpRateLimiter,
  validateRequest({ body: requestOtpSchema }),
  requestOtpController
);

// Alias: /auth/send-phone-otp
router.post(
  '/send-phone-otp',
  otpRateLimiter,
  validateRequest({ body: requestOtpSchema }),
  requestOtpController
);

router.post(
  '/otp/verify',
  otpRateLimiter,
  validateRequest({ body: verifyOtpSchema }),
  verifyOtpController
);

// Alias: /auth/verify-phone
router.post(
  '/verify-phone',
  otpRateLimiter,
  validateRequest({ body: verifyOtpSchema }),
  verifyOtpController
);

// Email Verification (Public with optionalAuth for session verification)
router.post(
  '/email/verify',
  authRateLimiter,
  optionalAuth,
  validateRequest({ body: verifyEmailSchema }),
  verifyEmailController
);

// Alias: /auth/verify-email
router.post(
  '/verify-email',
  authRateLimiter,
  optionalAuth,
  validateRequest({ body: verifyEmailSchema }),
  verifyEmailController
);

router.post(
  '/refresh',
  validateRequest({ body: refreshTokenSchema }),
  refreshTokenController
);

router.post('/logout', logoutController);

// --- Authenticated Endpoints ---
router.use(authenticate);

router.get('/me', getMeController);

router.post(
  '/password/change',
  validateRequest({ body: changePasswordSchema }),
  changePasswordController
);

// Aliases: /auth/change-password (POST & PUT)
router.post(
  '/change-password',
  validateRequest({ body: changePasswordSchema }),
  changePasswordController
);
router.put(
  '/change-password',
  validateRequest({ body: changePasswordSchema }),
  changePasswordController
);

// Alias: /auth/update-profile (PUT & PATCH)
router.put(
  '/update-profile',
  validateRequest({ body: updateProfileSchema }),
  updateProfileController
);
router.patch(
  '/update-profile',
  validateRequest({ body: updateProfileSchema }),
  updateProfileController
);

router.get('/sessions', listSessionsController);
router.delete('/sessions/:sessionId', revokeSessionController);
router.post('/logout-all', logoutEverywhereController);

// Biometric Device Management (Authenticated)
router.post(
  '/biometric/enable',
  validateRequest({ body: enableBiometricSchema }),
  enableBiometricController
);
router.post(
  '/biometric/disable',
  validateRequest({ body: disableBiometricSchema }),
  disableBiometricController
);

export const authRoutes = router;

