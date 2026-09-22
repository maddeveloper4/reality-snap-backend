import { CorsOptions } from 'cors';
import { config } from './env.config';

/**
 * Hardcoded allowed origins that are always permitted across environments.
 */
const HARDCODED_ALLOWED_ORIGINS: string[] = [
  'https://main.dde5okqpex8z6.amplifyapp.com',
];

/**
 * Parses and resolves allowed CORS origins.
 */
const getAllowedOrigins = (): (string | RegExp)[] | boolean => {
  const originSetting = config?.security?.corsOrigin;

  if (config.isProduction) {
    const origins: (string | RegExp)[] = [...HARDCODED_ALLOWED_ORIGINS];
    if (originSetting && originSetting !== '*') {
      origins.push(...originSetting.split(',').map((origin) => origin.trim()).filter(Boolean));
    }
    if (config.app.frontendUrl && !origins.includes(config.app.frontendUrl)) {
      origins.push(config.app.frontendUrl);
    }
    if (config.app.adminUrl) {
      try {
        const adminOrigin = new URL(config.app.adminUrl).origin;
        if (!origins.includes(adminOrigin) && !origins.includes(config.app.adminUrl)) {
          origins.push(adminOrigin);
        }
      } catch {
        if (!origins.includes(config.app.adminUrl)) {
          origins.push(config.app.adminUrl);
        }
      }
    }
    return origins.length > 0 ? origins : false;
  }

  if (!originSetting || originSetting === '*') {
    return true;
  }

  const origins: (string | RegExp)[] = [
    ...HARDCODED_ALLOWED_ORIGINS,
    ...originSetting
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  ];

  // Automatically include configured frontend and admin URLs if not wildcard
  if (config.app.frontendUrl && !origins.includes(config.app.frontendUrl)) {
    origins.push(config.app.frontendUrl);
  }

  if (config.app.adminUrl) {
    try {
      const adminOrigin = new URL(config.app.adminUrl).origin;
      if (!origins.includes(adminOrigin) && !origins.includes(config.app.adminUrl)) {
        origins.push(adminOrigin);
      }
    } catch {
      if (!origins.includes(config.app.adminUrl)) {
        origins.push(config.app.adminUrl);
      }
    }
  }

  return origins;
};

/**
 * Standard CORS configuration for Express app & HTTP requests.
 */
export const corsOptions: CorsOptions = {
  origin: (requestOrigin, callback) => {
    const allowed = getAllowedOrigins();

    // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
    if (!requestOrigin || allowed === true) {
      return callback(null, true);
    }

    if (Array.isArray(allowed)) {
      const isAllowed = allowed.some((allowedOrigin) => {
        if (typeof allowedOrigin === 'string') {
          return allowedOrigin.replace(/\/$/, '') === requestOrigin.replace(/\/$/, '');
        }
        return allowedOrigin.test(requestOrigin);
      });

      if (isAllowed) {
        return callback(null, true);
      }
    }

    return callback(new Error(`CORS origin '${requestOrigin}' not allowed by policy`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-Refresh-Token',
    'X-CSRF-Token',
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range', 'Authorization'],
  maxAge: 86400, // 24 hours preflight cache
  optionsSuccessStatus: 204,
};

/**
 * CORS configuration for Socket.IO gateway.
 */
export const socketCorsOptions = {
  origin: config?.security?.corsOrigin === '*' ? true : (getAllowedOrigins() as any),
  credentials: true,
  methods: ['GET', 'POST'],
};
