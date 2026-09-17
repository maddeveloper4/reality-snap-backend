import { z } from 'zod';

// Strict whitelist of public registration roles to prevent privilege escalation
export const PUBLIC_REGISTER_ROLES = ['buyer', 'agent', 'owner', 'builder', 'vendor'] as const;

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  role: z.enum(PUBLIC_REGISTER_ROLES).default('buyer'),
});

export const loginSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    const id = val.identifier || val.email || val.customId || val.userId;
    if (id) {
      return { ...val, email: id };
    }
  }
  return val;
}, z.object({
  email: z.string().min(1, 'Email or Role ID is required'),
  password: z.string().min(1, 'Password is required'),
}));

export const refreshTokenSchema = z.object({
  refreshToken: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const resetPasswordSchema = z
  .object({
    email: z.string().email('Invalid email address').optional(),
    otp: z.string().min(4, 'OTP must be at least 4 characters').optional(),
    token: z.string().optional(),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  })
  .refine((data) => Boolean(data.token || (data.email && data.otp)), {
    message: 'Either a valid reset token or both email and OTP must be provided',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const requestOtpSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    if (!val.identifier && val.phone) {
      return { ...val, identifier: val.phone, type: 'phone' };
    }
    if (!val.identifier && val.email) {
      return { ...val, identifier: val.email, type: 'email' };
    }
  }
  return val;
}, z.object({
  identifier: z.string().min(1, 'Email or Phone is required'),
  type: z.enum(['email', 'phone', 'password_reset']).default('email'),
}));

export const verifyOtpSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object') {
    if (!val.identifier && val.phone) {
      return { ...val, identifier: val.phone, type: 'phone' };
    }
    if (!val.identifier && val.email) {
      return { ...val, identifier: val.email, type: 'email' };
    }
  }
  return val;
}, z.object({
  identifier: z.string().min(1, 'Email or Phone is required'),
  otp: z.string().min(4, 'OTP code is required'),
  type: z.enum(['email', 'phone', 'password_reset']).default('email'),
}));

export const verifyEmailSchema = z
  .object({
    otp: z.string().min(4, 'OTP code is required').optional(),
    token: z.string().optional(),
  })
  .refine((data) => Boolean(data.otp || data.token), {
    message: 'Either OTP or verification token must be provided',
  });

export const googleAuthSchema = z.object({
  credential: z.string().min(1, 'Google credential token is required'),
  role: z.enum(['buyer', 'owner', 'agent', 'builder', 'vendor']).optional(),
});

export const enableBiometricSchema = z.object({
  deviceId: z.string().min(3, 'Device ID must be at least 3 characters'),
  deviceName: z.string().optional(),
  publicKey: z.string().optional(),
});

export const biometricLoginSchema = z.object({
  deviceId: z.string().min(3, 'Device ID must be at least 3 characters'),
  biometricToken: z.string().min(16, 'Biometric token must be at least 16 characters'),
});

export const disableBiometricSchema = z.object({
  deviceId: z.string().min(3, 'Device ID must be at least 3 characters'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type GoogleAuthInput = z.infer<typeof googleAuthSchema>;
export type EnableBiometricInput = z.infer<typeof enableBiometricSchema>;
export type BiometricLoginInput = z.infer<typeof biometricLoginSchema>;
export type DisableBiometricInput = z.infer<typeof disableBiometricSchema>;

