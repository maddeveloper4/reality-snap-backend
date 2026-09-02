import { SmartRateLimitStore } from '../../src/middlewares/rate-limit.middleware';
import * as redisConfig from '../../src/config/redis.config';

describe('Unit: SmartRateLimitStore Fault-Tolerant Fallback (HIGH-02)', () => {
  let store: SmartRateLimitStore;

  beforeEach(() => {
    jest.clearAllMocks();
    store = new SmartRateLimitStore('test-limit');
    store.init({ windowMs: 60 * 1000 } as any);
  });

  describe('Fallback to MemoryStore when Redis is offline', () => {
    beforeEach(() => {
      jest.spyOn(redisConfig, 'getRedis').mockReturnValue(null as any);
      jest.spyOn(redisConfig, 'isRedisHealthy').mockReturnValue(false);
    });

    it('should increment hits sequentially in memory instead of returning static 1 hit', async () => {
      const clientKey = '192.168.1.100';

      const hit1 = await store.increment(clientKey);
      expect(hit1.totalHits).toBe(1);
      expect(hit1.resetTime).toBeInstanceOf(Date);

      const hit2 = await store.increment(clientKey);
      expect(hit2.totalHits).toBe(2);

      const hit3 = await store.increment(clientKey);
      expect(hit3.totalHits).toBe(3);
    });

    it('should decrement client hits on memory store', async () => {
      const clientKey = '192.168.1.101';

      await store.increment(clientKey);
      await store.increment(clientKey);
      await store.decrement(clientKey);

      const nextHit = await store.increment(clientKey);
      expect(nextHit.totalHits).toBe(2);
    });

    it('should reset client key hits on memory store', async () => {
      const clientKey = '192.168.1.102';

      await store.increment(clientKey);
      await store.increment(clientKey);
      await store.resetKey(clientKey);

      const freshHit = await store.increment(clientKey);
      expect(freshHit.totalHits).toBe(1);
    });
  });

  describe('Fallback to MemoryStore when Redis throws a runtime command error', () => {
    it('should catch Redis runtime error and fall back to memory store seamlessly', async () => {
      const mockFaultyRedisStore = {
        increment: jest.fn().mockRejectedValue(new Error('READONLY Redis replica')),
        decrement: jest.fn().mockRejectedValue(new Error('READONLY Redis replica')),
        resetKey: jest.fn().mockRejectedValue(new Error('READONLY Redis replica')),
      };

      (store as any).getRedisStore = jest.fn().mockReturnValue(mockFaultyRedisStore);

      const clientKey = '192.168.1.103';

      const hit1 = await store.increment(clientKey);
      expect(hit1.totalHits).toBe(1);

      const hit2 = await store.increment(clientKey);
      expect(hit2.totalHits).toBe(2);

      await store.decrement(clientKey);
      const hitAfterDec = await store.increment(clientKey);
      expect(hitAfterDec.totalHits).toBe(2);
    });
  });
});

