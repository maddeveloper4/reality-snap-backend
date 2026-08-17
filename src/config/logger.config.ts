import pino, { LoggerOptions } from 'pino';
import { config } from './env.config';

const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'password',
  '*.password',
  'currentPassword',
  'newPassword',
  'token',
  'accessToken',
  'refreshToken',
  'otp',
  'code',
];

const options: LoggerOptions = {
  level: config.isTest ? 'silent' : 'info',
  base: { service: 'reality-snap-server', env: config.env },
  redact: { paths: REDACTED_PATHS, censor: '[redacted]' },
  timestamp: pino.stdTimeFunctions.isoTime,
};

export const logger = config.isDevelopment
  ? pino({
      ...options,
      transport: {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname' },
      },
    })
  : pino(options);

export const createLogger = (moduleName: string) => logger.child({ module: moduleName });
