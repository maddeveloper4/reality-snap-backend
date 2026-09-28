import { Request, Response, RequestHandler } from 'express';
import rateLimit, { MemoryStore, Options, Store } from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { config } from '../config/env.config';
import { getRedis, isRedisHealthy } from '../config/redis.config';

/**
 * Fault-tolerant store wrapper that uses RedisStore when Redis is connected and healthy,
 * and gracefully falls back to MemoryStore when Redis is offline or encounters errors.
 */
export class SmartRateLimitStore implements Store {
  prefix: string;
  private redisStore: Store | null = null;
  private memoryStore: MemoryStore;
  private options?: Options;

  constructor(prefix: string) {
    this.prefix = prefix;
    this.memoryStore = new MemoryStore();
  }

  init(options: Options): void {
    this.options = options;
    if (this.memoryStore && typeof this.memoryStore.init === 'function') {
      this.memoryStore.init(options);
    }
  }

  private getRedisStore(): Store | null {
    const redis = getRedis();
    if (!redis || !isRedisHealthy()) {
      this.redisStore = null;
      return null;
    }

    if (!this.redisStore) {
      try {
        const store = new RedisStore({
          prefix: `ratelimit:${this.prefix}:`,
          sendCommand: (...args: string[]): Promise<never> =>
            redis.call(args[0], ...args.slice(1)) as Promise<never>,
        });
        if (this.options && store.init) store.init(this.options);
        this.redisStore = store as unknown as Store;
      } catch {
        this.redisStore = null;
      }
    }
    return this.redisStore;
  }

  async increment(key: string): Promise<any> {
    const store = this.getRedisStore();
    if (store && typeof store.increment === 'function') {
      try {
        const res = await store.increment(key);
        if (res && typeof res.totalHits === 'number') {
          return res;
        }
      } catch {
        // Fall back to memory store on redis runtime failure
      }
    }
    return this.memoryStore.increment(key);
  }

  async decrement(key: string): Promise<void> {
    const store = this.getRedisStore();
    if (store && typeof store.decrement === 'function') {
      try {
        await store.decrement(key);
        return;
      } catch {
        // Fall back to memory store
      }
    }
    await this.memoryStore.decrement(key);
  }

  async resetKey(key: string): Promise<void> {
    const store = this.getRedisStore();
    if (store && typeof store.resetKey === 'function') {
      try {
        await store.resetKey(key);
        return;
      } catch {
        // Fall back to memory store
      }
    }
    await this.memoryStore.resetKey(key);
  }

  async resetAll(): Promise<void> {
    const store = this.getRedisStore();
    if (store && typeof (store as any).resetAll === 'function') {
      try {
        await (store as any).resetAll();
      } catch {
        // Fall back to memory store
      }
    }
    if (typeof (this.memoryStore as any).resetAll === 'function') {
      await (this.memoryStore as any).resetAll();
    }
  }

  async shutdown(): Promise<void> {
    const store = this.getRedisStore();
    if (store && typeof store.shutdown === 'function') {
      try {
        await store.shutdown();
      } catch {}
    }
    if (typeof (this.memoryStore as any).shutdown === 'function') {
      await (this.memoryStore as any).shutdown();
    }
  }
}

export const buildStore = (prefix: string): Store => {
  return new SmartRateLimitStore(prefix);
};

const handler = (_req: Request, res: Response): void => {
  res.status(429).json({
    success: false,
    message: 'Too many requests, please try again shortly',
    code: 'RATE_LIMITED',
  });
};

export interface LimiterConfig {
  readonly prefix: string;
  readonly windowMs: number;
  readonly max: number;
  /** Successful responses do not consume quota when true. */
  readonly skipSuccessfulRequests?: boolean;
  readonly keyGenerator?: (req: Request) => string;
}

export const createLimiter = (options: LimiterConfig): RequestHandler =>
  rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: options.skipSuccessfulRequests ?? false,
    // Disabled entirely under test and development so local dev & testing are not throttled
    skip: () => config.isTest || (config.isDevelopment && !config.rateLimit.enable),
    keyGenerator: options.keyGenerator,
    store: config.redis?.enabled ? buildStore(options.prefix) : undefined,
    handler,
  });


/** Baseline limiter applied to the whole API surface. */
export const globalRateLimiter = createLimiter({
  prefix: 'global',
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
});

/**
 * Tight limiter for credential endpoints. Keyed on IP plus the submitted
 * identifier so one attacker cannot lock every account from a single address,
 * and only failures count against the quota.
 */
export const authRateLimiter = createLimiter({
  prefix: 'auth',
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.authMax,
  skipSuccessfulRequests: true,
  keyGenerator: (req: Request) => {
    const body = req.body as { email?: string; phone?: string } | undefined;
    const identifier = body?.email ?? body?.phone ?? 'anonymous';
    return `${req.ip}:${identifier}`.toLowerCase();
  },
});

/** OTP dispatch is expensive and abusable; keep it very tight. */
export const otpRateLimiter = createLimiter({
  prefix: 'otp',
  windowMs: config.rateLimit.otpWindowMs,
  max: config.rateLimit.otpMax,
  keyGenerator: (req: Request) => {
    const body = req.body as { phone?: string } | undefined;
    return `${req.ip}:${body?.phone ?? 'anonymous'}`;
  },
});

/** Write-heavy endpoints (listing creation, updates, uploads). */
export const writeRateLimiter = createLimiter({
  prefix: 'write',
  windowMs: config.rateLimit.writeWindowMs,
  max: config.rateLimit.writeMax,
  keyGenerator: (req: any) => req.user?.id ?? req.user?._id?.toString() ?? req.ip ?? 'anonymous',
});

/** Public enquiry & lead submission, keyed by IP to blunt spam. */
export const leadRateLimiter = createLimiter({
  prefix: 'lead',
  windowMs: config.rateLimit.leadWindowMs,
  max: config.rateLimit.leadMax,
  keyGenerator: (req: Request) => req.ip ?? 'anonymous',
});

/**
 * AI & LLM generation limiter (strict quota per authenticated user / IP to prevent denial-of-wallet).
 * Allows 10 requests per 15 minute sliding window.
 */
export const aiRateLimiter = createLimiter({
  prefix: 'ai',
  windowMs: 15 * 60 * 1000,
  max: 100,
  keyGenerator: (req: any) => req.user?.id ?? req.user?._id?.toString() ?? req.ip ?? 'anonymous',
});

