import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { buildCacheKey, cacheGet, cacheSet, CacheNamespace } from '../utils/cache.service';

/**
 * Express middleware to transparently cache GET endpoint responses in Redis.
 *
 * @param namespace Namespaced prefix for key grouping (e.g. 'property:list')
 * @param ttlSeconds Cache expiration time in seconds (default 120s)
 */
export const cacheResponse = (namespace: CacheNamespace, ttlSeconds = 120) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // If Redis is disabled or request is not GET, pass through immediately
    if (!config?.redis?.enabled || req.method !== 'GET') {
      return next();
    }

    const key = buildCacheKey(namespace, {
      path: req.path,
      ...req.query,
      ...(req.user?.id ? { authUser: req.user.id } : {}),
    });

    try {
      const cached = await cacheGet<any>(key);
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('X-Cache-TTL', ttlSeconds.toString());
        res.status(200).json(cached);
        return;
      }
    } catch {
      // Fall through on cache error
    }

    res.setHeader('X-Cache', 'MISS');
    res.setHeader('X-Cache-TTL', ttlSeconds.toString());

    // Intercept res.json to capture response payload before sending
    const originalJson = res.json.bind(res);
    res.json = ((body: any) => {
      if (res.statusCode >= 200 && res.statusCode < 300 && body) {
        // Fire-and-forget cache write
        cacheSet(key, body, ttlSeconds).catch(() => {});
      }
      return originalJson(body);
    }) as any;

    next();
  };
};
