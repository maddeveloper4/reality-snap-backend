import { Router } from 'express';
import {
  registerController,
  loginController,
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
} from './auth.controller';
import { validateRequest, authRateLimiter, otpRateLimiter, authenticate } from '../../middlewares';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  requestOtpSchema,
  verifyOtpSchema,
  verifyEmailSchema,
  refreshTokenSchema,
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
  '/password/forgot',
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

router.post(
  '/otp/request',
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

router.post(
  '/email/verify',
  validateRequest({ body: verifyEmailSchema }),
  verifyEmailController
);

router.get('/sessions', listSessionsController);
router.delete('/sessions/:sessionId', revokeSessionController);
router.post('/logout-all', logoutEverywhereController);

export const authRoutes = router;
