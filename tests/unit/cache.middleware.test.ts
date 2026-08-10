import { Request, Response } from 'express';
import { cacheResponse } from '../../src/middlewares/cache.middleware';

describe('Unit: Cache Middleware (cacheResponse)', () => {
  it('should export cacheResponse factory function', () => {
    expect(typeof cacheResponse).toBe('function');
    const middleware = cacheResponse('test:namespace', 60);
    expect(typeof middleware).toBe('function');
  });

  it('should bypass non-GET requests immediately', async () => {
    const middleware = cacheResponse('test:namespace', 60);
    const req = { method: 'POST', path: '/test', query: {} } as Request;
    const res = { setHeader: jest.fn() } as unknown as Response;
    const next = jest.fn();

    await middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.setHeader).not.toHaveBeenCalled();
  });

  it('should handle cache MISS on GET request, inject headers and call next()', async () => {
    const middleware = cacheResponse('test:namespace', 120);
    const req = { method: 'GET', path: '/test-miss', query: {} } as Request;
    const res = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;
    const next = jest.fn();

    await middleware(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith('X-Cache', 'MISS');
    expect(res.setHeader).toHaveBeenCalledWith('X-Cache-TTL', '120');
    expect(next).toHaveBeenCalledTimes(1);
  });
});
