import { z } from 'zod';

describe('Unit: Environment Hardening (superRefine)', () => {
  const baseSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    JWT_SECRET: z.string().default('re_marketplace_jwt_secret_key_2026_prod'),
    JWT_REFRESH_SECRET: z.string().default('re_marketplace_refresh_secret_key_2026_prod'),
    COOKIE_SECRET: z.string().default('dev_cookie_secret_reality_snap_key'),
  }).superRefine((data, ctx) => {
    if (data.NODE_ENV !== 'production') return;

    const DEV_DEFAULTS = new Set([
      're_marketplace_jwt_secret_key_2026_prod',
      're_marketplace_refresh_secret_key_2026_prod',
      'dev_cookie_secret_reality_snap_key',
    ]);

    const secrets = [
      { name: 'JWT_SECRET', value: data.JWT_SECRET },
      { name: 'JWT_REFRESH_SECRET', value: data.JWT_REFRESH_SECRET },
      { name: 'COOKIE_SECRET', value: data.COOKIE_SECRET },
    ];

    for (const { name, value } of secrets) {
      if (value.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [name],
          message: `[Production] ${name} must be at least 32 characters long.`,
        });
      }
      if (DEV_DEFAULTS.has(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [name],
          message: `[Production] ${name} is set to a known dev default.`,
        });
      }
    }
  });

  it('should pass in development mode even with short/default secrets', () => {
    const res = baseSchema.safeParse({
      NODE_ENV: 'development',
      JWT_SECRET: 'short_dev_secret',
    });
    expect(res.success).toBe(true);
  });

  it('should fail in production mode if secret is under 32 characters', () => {
    const res = baseSchema.safeParse({
      NODE_ENV: 'production',
      JWT_SECRET: 'short_secret_under_32_chars',
      JWT_REFRESH_SECRET: 'valid_refresh_secret_with_more_than_32_characters_long_123',
      COOKIE_SECRET: 'valid_cookie_secret_with_more_than_32_characters_long_123',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const issues = res.error.issues.map((i) => i.path[0]);
      expect(issues).toContain('JWT_SECRET');
    }
  });

  it('should fail in production mode if secret uses dev default value', () => {
    const res = baseSchema.safeParse({
      NODE_ENV: 'production',
      JWT_SECRET: 're_marketplace_jwt_secret_key_2026_prod',
      JWT_REFRESH_SECRET: 'valid_refresh_secret_with_more_than_32_characters_long_123',
      COOKIE_SECRET: 'valid_cookie_secret_with_more_than_32_characters_long_123',
    });
    expect(res.success).toBe(false);
  });

  it('should pass in production mode when secrets are valid and >= 32 characters', () => {
    const res = baseSchema.safeParse({
      NODE_ENV: 'production',
      JWT_SECRET: 'super_strong_production_jwt_access_secret_key_2026_secure',
      JWT_REFRESH_SECRET: 'super_strong_production_jwt_refresh_secret_key_2026_secure',
      COOKIE_SECRET: 'super_strong_production_cookie_secret_key_2026_secure',
    });
    expect(res.success).toBe(true);
  });
});
