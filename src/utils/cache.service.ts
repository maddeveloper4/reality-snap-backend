import { getRedis } from '../config/redis.config';
import { logger } from '../config/logger.config';

/** Namespaced key prefixes keep unrelated data separable and flushable. */
export const CACHE_KEYS = {
  propertyList: 'property:list',
  propertyDetail: 'property:detail',
  projectList: 'project:list',
  projectDetail: 'project:detail',
  search: 'search:global',
  content: 'content:article',
  contentLocation: 'content:location',
  builderList: 'builder:list',
  builderDetail: 'builder:detail',
  vendorList: 'vendor:list',
  vendorDetail: 'vendor:detail',
  agentList: 'agent:list',
  agentDetail: 'agent:detail',
  auctionList: 'auction:list',
  auctionDetail: 'auction:detail',
} as const;

export type CacheNamespace = (typeof CACHE_KEYS)[keyof typeof CACHE_KEYS] | string;

/** Builds a deterministic cache key from a namespace and query parameters. */
export const buildCacheKey = (
  namespace: CacheNamespace,
  parts: Record<string, unknown>
): string => {
  const normalised = Object.keys(parts)
    .sort()
    .filter((key) => parts[key] !== undefined && parts[key] !== null && parts[key] !== '')
    .map((key) => `${key}=${JSON.stringify(parts[key])}`)
    .join('&');

  return `${namespace}:${normalised || 'all'}`;
};

/** Reads a JSON value. Returns `null` on miss, disabled cache or error. */
export const cacheGet = async <T>(key: string): Promise<T | null> => {
  const redis = getRedis();
  if (!redis) return null;

  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (error: any) {
    logger.debug({ err: error.message, key }, '[Cache] Read failed');
    return null;
  }
};

/** Writes a JSON value with a TTL. Failures are swallowed gracefully. */
export const cacheSet = async (key: string, value: unknown, ttlSeconds = 120): Promise<void> => {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (error: any) {
    logger.debug({ err: error.message, key }, '[Cache] Write failed');
  }
};

/** Read-through helper (cache-aside): returns cached value or executes loader function. */
export const cacheRemember = async <T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<T> => {
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;

  const value = await loader();
  await cacheSet(key, value, ttlSeconds);
  return value;
};

/** Removes every key matching a namespace pattern using SCAN. */
export const cacheInvalidateNamespace = async (namespace: CacheNamespace): Promise<void> => {
  const redis = getRedis();
  if (!redis) return;

  try {
    let cursor = '0';
    do {
      const [next, keys] = await redis.scan(cursor, 'MATCH', `${namespace}:*`, 'COUNT', 200);
      cursor = next;
      if (keys.length > 0) await redis.del(...keys);
    } while (cursor !== '0');
  } catch (error: any) {
    logger.debug({ err: error.message, namespace }, '[Cache] Namespace invalidation failed');
  }
};

/** Deletes a single target key. */
export const cacheDelete = async (key: string): Promise<void> => {
  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.del(key);
  } catch (error: any) {
    logger.debug({ err: error.message, key }, '[Cache] Delete failed');
  }
};
