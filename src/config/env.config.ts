import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  API_PREFIX: z.string().startsWith('/').default('/api/v1'),
  API_VERSION: z.string().default('v1'),
  APP_NAME: z.string().default('Reality Snap'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  ADMIN_URL: z.string().default('http://localhost:3000/admin'),
  BACKEND_URL: z.string().default('http://localhost:5001'),

  MONGODB_URI: z.string().default('mongodb://localhost:27017/reality_snap_db'),

  JWT_SECRET: z.string().default('re_marketplace_jwt_secret_key_2026_prod'),
  JWT_EXPIRES_IN: z.string().default(process.env.JWT_EXPIRE || '7d'),
  JWT_REFRESH_SECRET: z.string().default('re_marketplace_refresh_secret_key_2026_prod'),
  JWT_REFRESH_EXPIRES_IN: z.string().default(process.env.JWT_REFRESH_EXPIRE || '30d'),

  COOKIE_SECRET: z.string().default('dev_cookie_secret_reality_snap_key'),
  CORS_ORIGIN: z.string().default('*'),

  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_FILE_SIZE_MB: z.coerce.number().default(10),
  MAX_VIDEO_SIZE_MB: z.coerce.number().default(100),
  MAX_IMAGE_SIZE_MB: z.coerce.number().default(10),
  MAX_DOCUMENT_SIZE_MB: z.coerce.number().default(25),

  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_REGION: z.string().default('ap-south-1'),
  AWS_S3_BUCKET: z.string().optional(),
  AWS_CLOUDFRONT_URL: z.string().optional(),

  SENDGRID_API_KEY: z.string().optional(),
  SENDGRID_FROM_EMAIL: z.string().optional(),
  SENDGRID_FROM_NAME: z.string().default('Real Estate Marketplace'),

  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_PHONE_NUMBER: z.string().optional(),

  WHATSAPP_API_URL: z.string().default('https://graph.facebook.com/v18.0'),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),

  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY_ID: z.string().optional(),
  FIREBASE_CLIENT_ID: z.string().optional(),
  FIREBASE_VAPID_PUBLIC_KEY: z.string().optional(),
  FIREBASE_VAPID_PRIVATE_KEY: z.string().optional(),

  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  ELASTICSEARCH_URL: z.string().optional(),
  ELASTICSEARCH_INDEX_PROPERTIES: z.string().default('properties'),
  ELASTICSEARCH_INDEX_PROJECTS: z.string().default('projects'),

  REDIS_URL: z.string().default('redis://localhost:6379'),
  REDIS_ENABLED: z.coerce.boolean().default(false),

  ENABLE_RATE_LIMIT: z.coerce.boolean().default(false),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().default(5000),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().default(500),

  OTP_RATE_LIMIT_WINDOW_MS: z.coerce.number().default(15 * 60 * 1000),
  OTP_RATE_LIMIT_MAX: z.coerce.number().default(5),

  WRITE_RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60 * 1000),
  WRITE_RATE_LIMIT_MAX: z.coerce.number().default(30),

  LEAD_RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60 * 60 * 1000),
  LEAD_RATE_LIMIT_MAX: z.coerce.number().default(20),

  OPENROUTER_API_KEY: z.string().optional().default(process.env.OPENAI_API_KEY || ''),
  OPENROUTER_MODEL: z.string().optional().default(process.env.OPENAI_MODEL || 'google/gemini-2.5-flash-pro'),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_MAPS_API_KEY: z.string().optional(),

  BACKUP_ENABLED: z.coerce.boolean().default(true),
  BACKUP_CRON: z.string().default('0 2 * * 0'),
  BACKUP_BUCKET: z.string().optional(),
  BACKUP_TEMP_PATH: z.string().default('./temp/backups'),
  BACKUP_STORAGE_PATH: z.string().default('./storage/backups'),
  BACKUP_DOWNLOAD_EXPIRY_SECONDS: z.coerce.number().default(300),
}).superRefine((data, ctx) => {
  // Only enforce strict secret validation in production
  if (data.NODE_ENV !== 'production') return;

  /** Known dev-default placeholder values that must never reach production. */
  const DEV_DEFAULTS = new Set([
    're_marketplace_jwt_secret_key_2026_prod',
    're_marketplace_refresh_secret_key_2026_prod',
    'dev_cookie_secret_reality_snap_key',
  ]);

  const secrets: Array<{ name: string; value: string }> = [
    { name: 'JWT_SECRET', value: data.JWT_SECRET },
    { name: 'JWT_REFRESH_SECRET', value: data.JWT_REFRESH_SECRET },
    { name: 'COOKIE_SECRET', value: data.COOKIE_SECRET },
  ];

  for (const { name, value } of secrets) {
    if (value.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [name],
        message: `[Production] ${name} must be at least 32 characters long. Got ${value.length}.`,
      });
    }
    if (DEV_DEFAULTS.has(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [name],
        message: `[Production] ${name} is set to a known dev default. Use a strong, unique secret.`,
      });
    }
  }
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
    apiVersion: envData.API_VERSION,
    frontendUrl: envData.FRONTEND_URL,
    adminUrl: envData.ADMIN_URL,
    backendUrl: envData.BACKEND_URL,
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

  auth: {
    googleClientId: envData.GOOGLE_CLIENT_ID,
  },

  security: {
    cookieSecret: envData.COOKIE_SECRET,
    corsOrigin: envData.CORS_ORIGIN,
  },

  storage: {
    driver: envData.STORAGE_DRIVER,
    uploadDir: envData.UPLOAD_DIR,
    maxFileSizeMb: envData.MAX_FILE_SIZE_MB,
    maxVideoSizeMb: envData.MAX_VIDEO_SIZE_MB,
    maxImageSizeMb: envData.MAX_IMAGE_SIZE_MB,
    maxDocumentSizeMb: envData.MAX_DOCUMENT_SIZE_MB,
    aws: {
      accessKeyId: envData.AWS_ACCESS_KEY_ID,
      secretAccessKey: envData.AWS_SECRET_ACCESS_KEY,
      region: envData.AWS_REGION,
      bucket: envData.AWS_S3_BUCKET,
      cloudfrontUrl: envData.AWS_CLOUDFRONT_URL,
    },
  },

  email: {
    sendgrid: {
      apiKey: envData.SENDGRID_API_KEY,
      fromEmail: envData.SENDGRID_FROM_EMAIL,
      fromName: envData.SENDGRID_FROM_NAME,
    },
  },

  sms: {
    twilio: {
      accountSid: envData.TWILIO_ACCOUNT_SID,
      authToken: envData.TWILIO_AUTH_TOKEN,
      phoneNumber: envData.TWILIO_PHONE_NUMBER,
    },
  },

  whatsapp: {
    apiUrl: envData.WHATSAPP_API_URL,
    phoneNumberId: envData.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: envData.WHATSAPP_ACCESS_TOKEN,
  },

  firebase: {
    projectId: envData.FIREBASE_PROJECT_ID,
    privateKey: envData.FIREBASE_PRIVATE_KEY,
    clientEmail: envData.FIREBASE_CLIENT_EMAIL,
    privateKeyId: envData.FIREBASE_PRIVATE_KEY_ID,
    clientId: envData.FIREBASE_CLIENT_ID,
    vapidPublicKey: envData.FIREBASE_VAPID_PUBLIC_KEY,
    vapidPrivateKey: envData.FIREBASE_VAPID_PRIVATE_KEY,
  },

  razorpay: {
    keyId: envData.RAZORPAY_KEY_ID,
    keySecret: envData.RAZORPAY_KEY_SECRET,
    webhookSecret: envData.RAZORPAY_WEBHOOK_SECRET,
  },

  payment: {
    razorpay: {
      keyId: envData.RAZORPAY_KEY_ID,
      keySecret: envData.RAZORPAY_KEY_SECRET,
      webhookSecret: envData.RAZORPAY_WEBHOOK_SECRET,
    },
    stripe: {
      secretKey: envData.STRIPE_SECRET_KEY,
      publishableKey: envData.STRIPE_PUBLISHABLE_KEY,
      webhookSecret: envData.STRIPE_WEBHOOK_SECRET,
    },
  },

  search: {
    elasticsearch: {
      url: envData.ELASTICSEARCH_URL,
      indexProperties: envData.ELASTICSEARCH_INDEX_PROPERTIES,
      indexProjects: envData.ELASTICSEARCH_INDEX_PROJECTS,
    },
  },

  redis: {
    url: envData.REDIS_URL,
    enabled: envData.REDIS_ENABLED,
  },

  rateLimit: {
    enable: envData.ENABLE_RATE_LIMIT,
    windowMs: envData.RATE_LIMIT_WINDOW_MS,
    max: envData.RATE_LIMIT_MAX,
    authMax: envData.AUTH_RATE_LIMIT_MAX,
    otpWindowMs: envData.OTP_RATE_LIMIT_WINDOW_MS,
    otpMax: envData.OTP_RATE_LIMIT_MAX,
    writeWindowMs: envData.WRITE_RATE_LIMIT_WINDOW_MS,
    writeMax: envData.WRITE_RATE_LIMIT_MAX,
    leadWindowMs: envData.LEAD_RATE_LIMIT_WINDOW_MS,
    leadMax: envData.LEAD_RATE_LIMIT_MAX,
  },

  openrouter: {
    apiKey: envData.OPENROUTER_API_KEY,
    model: envData.OPENROUTER_MODEL,
  },

  maps: {
    googleMapsApiKey: envData.GOOGLE_MAPS_API_KEY,
  },

  backup: {
    enabled: envData.BACKUP_ENABLED,
    cron: envData.BACKUP_CRON,
    bucket: envData.BACKUP_BUCKET || envData.AWS_S3_BUCKET || 'reality-snap-db-backups',
    tempPath: envData.BACKUP_TEMP_PATH,
    storagePath: envData.BACKUP_STORAGE_PATH,
    downloadExpirySeconds: envData.BACKUP_DOWNLOAD_EXPIRY_SECONDS,
  },
};

export type Config = typeof config;
