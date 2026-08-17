import Redis, { type RedisOptions } from 'ioredis';
import { config } from './env.config';
import { logger } from './logger.config';

let client: Redis | null = null;
let connectionFailed = false;

const options: RedisOptions = {
  lazyConnect: true,
  maxRetriesPerRequest: 2,
  enableOfflineQueue: false,
  connectTimeout: 5000,
  retryStrategy: (attempt) => {
    if (attempt > 5) return null;
    return Math.min(attempt * 200, 2000);
  },
};

/**
 * Returns the shared Redis client, or `null` when Redis is disabled or unreachable.
 * Callers treat `null` as "cache unavailable" and degrade gracefully.
 */
export const getRedis = (): Redis | null => {
  if (!config?.redis?.enabled || connectionFailed) return null;
  if (client) return client;

  client = new Redis(config.redis.url, options);

  client.on('error', (error: Error) => {
    logger.warn({ err: error.message }, '[Redis] Connection error — falling back to degraded (no-cache) mode');
  });
  client.on('connect', () => logger.info('[Redis] Connection established successfully'));
  client.on('close', () => logger.warn('[Redis] Connection closed'));

  return client;
};

/** Eagerly connects to Redis during server bootstrap. */
export const connectRedis = async (): Promise<void> => {
  const instance = getRedis();
  if (!instance) {
    logger.info('[Redis] Caching disabled or offline; running in degraded in-memory mode');
    return;
  }

  try {
    await instance.connect();
  } catch (error: any) {
    connectionFailed = true;
    logger.warn({ err: error.message }, '[Redis] Startup connection failed; continuing without Redis cache');
  }
};

/** Gracefully closes the Redis connection on shutdown. */
export const disconnectRedis = async (): Promise<void> => {
  if (!client) return;
  try {
    await client.quit();
  } catch {
    client.disconnect();
  }
  client = null;
  logger.info('[Redis] Connection closed gracefully');
};

/** Check whether Redis is connected and ready. */
export const isRedisHealthy = (): boolean => client?.status === 'ready';
