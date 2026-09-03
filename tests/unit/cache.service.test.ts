import {
  buildCacheKey,
  cacheGet,
  cacheSet,
  cacheRemember,
  cacheDelete,
  cacheInvalidateNamespace,
  CACHE_KEYS,
} from '../../src/utils/cache.service';
import { isRedisHealthy } from '../../src/config/redis.config';

describe('Unit: Cache Service & Redis Integration', () => {
  describe('buildCacheKey', () => {
    it('should generate a deterministic sorted cache key from query params', () => {
      const key1 = buildCacheKey(CACHE_KEYS.propertyList, { city: 'Mumbai', page: 1, limit: 10 });
      const key2 = buildCacheKey(CACHE_KEYS.propertyList, { limit: 10, city: 'Mumbai', page: 1 });

      expect(key1).toBe(key2);
      expect(key1).toContain('property:list:city="Mumbai"&limit=10&page=1');
    });

    it('should ignore undefined, null, and empty query params', () => {
      const key = buildCacheKey(CACHE_KEYS.propertyList, { city: 'Delhi', minPrice: null, maxPrice: undefined, keyword: '' });
      expect(key).toBe('property:list:city="Delhi"');
    });

    it('should append "all" if query object is empty', () => {
      const key = buildCacheKey(CACHE_KEYS.propertyList, {});
      expect(key).toBe('property:list:all');
    });
  });

  describe('Degraded / Fault-Tolerant Cache Operations', () => {
    it('isRedisHealthy should return boolean without throwing', () => {
      const healthy = isRedisHealthy();
      expect(typeof healthy).toBe('boolean');
    });

    it('cacheGet should return null when Redis is uninitialized or key is missing', async () => {
      const result = await cacheGet('non_existent_key_123');
      expect(result).toBeNull();
    });

    it('cacheSet should handle execution without error', async () => {
      await expect(cacheSet('test_key', { hello: 'world' }, 10)).resolves.not.toThrow();
    });

    it('cacheRemember should fall back to loader function when cache misses', async () => {
      const loader = jest.fn().mockResolvedValue({ loaded: true });
      const result = await cacheRemember('test_remember_key', 60, loader);

      expect(loader).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ loaded: true });
    });

    it('cacheInvalidateNamespace should run without throwing', async () => {
      await expect(cacheInvalidateNamespace(CACHE_KEYS.propertyList)).resolves.not.toThrow();
      await expect(cacheInvalidateNamespace(CACHE_KEYS.propertyDetail)).resolves.not.toThrow();
    });

    it('cacheDelete should run without throwing', async () => {
      await expect(cacheDelete('test_key')).resolves.not.toThrow();
    });
  });
});
