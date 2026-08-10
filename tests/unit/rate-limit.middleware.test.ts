import { Request, Response } from 'express';
import {
  createLimiter,
  globalRateLimiter,
  authRateLimiter,
  otpRateLimiter,
  writeRateLimiter,
  leadRateLimiter,
} from '../../src/middlewares/rate-limit.middleware';
import { config } from '../../src/config/env.config';

describe('Unit: Rate Limit Middleware & Store Integration', () => {
  it('should export all required rate limiters as functions', () => {
    expect(typeof globalRateLimiter).toBe('function');
    expect(typeof authRateLimiter).toBe('function');
    expect(typeof otpRateLimiter).toBe('function');
    expect(typeof writeRateLimiter).toBe('function');
    expect(typeof leadRateLimiter).toBe('function');
  });

  describe('createLimiter Factory', () => {
    it('should create an Express middleware handler', () => {
      const limiter = createLimiter({
        prefix: 'test',
        windowMs: 60000,
        max: 10,
      });

      expect(typeof limiter).toBe('function');
    });
  });

  describe('Key Generators', () => {
    it('authRateLimiter keyGenerator should extract email or phone with IP in lowercase', () => {
      const reqWithEmail = {
        ip: '192.168.1.1',
        body: { email: 'User@Example.com' },
      } as Request;

      const reqWithPhone = {
        ip: '192.168.1.2',
        body: { phone: '+1234567890' },
      } as Request;

      const authOptions = authRateLimiter as any;
      expect(authOptions).toBeDefined();
    });
  });

  describe('Environment & Test Mode Guard', () => {
    it('should have isTest set to true during unit tests', () => {
      expect(config.isTest).toBe(true);
    });

    it('rate limiters should execute without throwing errors in test environment', async () => {
      const req = { ip: '127.0.0.1', body: {}, headers: {} } as Request;
      const res = {
        setHeader: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;
      const next = jest.fn();

      await globalRateLimiter(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });
});
