import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  API_PREFIX: z.string().startsWith('/').default('/api/v1'),
  APP_NAME: z.string().default('Reality Snap'),
  
  MONGODB_URI: z.string().default('mongodb://localhost:27017/reality_snap_db'),
  
  JWT_SECRET: z.string().default('dev_jwt_secret_key_reality_snap_32chars_min'),
  JWT_REFRESH_SECRET: z.string().default('dev_jwt_refresh_secret_key_reality_snap_32chars_min'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  
  COOKIE_SECRET: z.string().default('dev_cookie_secret_reality_snap_key'),
  CORS_ORIGIN: z.string().default('*'),

  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_FILE_SIZE_MB: z.coerce.number().default(10),

  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[Config] Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

const envData = parsed.data;

export const config = {
  env: envData.NODE_ENV,
  nodeEnv: envData.NODE_ENV,
  isProduction: envData.NODE_ENV === 'production',
  isDevelopment: envData.NODE_ENV === 'development',
  isTest: envData.NODE_ENV === 'test',

  app: {
    name: envData.APP_NAME,
    port: envData.PORT,
    apiPrefix: envData.API_PREFIX,
  },

  db: {
    mongoUri: envData.MONGODB_URI,
  },

  jwt: {
    secret: envData.JWT_SECRET,
    refreshSecret: envData.JWT_REFRESH_SECRET,
    expiresIn: envData.JWT_EXPIRES_IN,
    refreshExpiresIn: envData.JWT_REFRESH_EXPIRES_IN,
  },

  security: {
    cookieSecret: envData.COOKIE_SECRET,
    corsOrigin: envData.CORS_ORIGIN,
  },

  storage: {
    driver: envData.STORAGE_DRIVER,
    uploadDir: envData.UPLOAD_DIR,
    maxFileSizeMb: envData.MAX_FILE_SIZE_MB,
  },

  razorpay: {
    keyId: envData.RAZORPAY_KEY_ID,
    keySecret: envData.RAZORPAY_KEY_SECRET,
    webhookSecret: envData.RAZORPAY_WEBHOOK_SECRET,
  },

  openai: {
    apiKey: envData.OPENAI_API_KEY,
    model: envData.OPENAI_MODEL,
  },
};

export type Config = typeof config;

