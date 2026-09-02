import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { checkHealth } from '../../src/modules/health/health.controller';
import * as redisConfig from '../../src/config/redis.config';

describe('Unit: Health Controller (MED-02 / Item 12)', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let jsonFn: jest.Mock;
  let statusFn: jest.Mock;

  beforeEach(() => {
    jsonFn = jest.fn();
    statusFn = jest.fn().mockReturnValue({ json: jsonFn });
    mockRequest = {};
    mockResponse = {
      status: statusFn,
    };
    jest.clearAllMocks();
  });

  it('should return 200 OK when database is connected (readyState: 1)', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
      writable: true,
    });
    jest.spyOn(redisConfig, 'isRedisHealthy').mockReturnValue(true);

    await checkHealth(mockRequest as Request, mockResponse as Response, jest.fn());

    expect(statusFn).toHaveBeenCalledWith(200);
    expect(jsonFn).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        status: 'healthy',
        message: 'Service is healthy',
        database: {
          status: 'connected',
          readyState: 1,
          healthy: true,
        },
        redis: {
          status: 'ready',
          healthy: true,
        },
      })
    );
  });

  it('should return 503 Service Unavailable when database is disconnected (readyState: 0)', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 0,
      configurable: true,
      writable: true,
    });
    jest.spyOn(redisConfig, 'isRedisHealthy').mockReturnValue(false);

    await checkHealth(mockRequest as Request, mockResponse as Response, jest.fn());

    expect(statusFn).toHaveBeenCalledWith(503);
    expect(jsonFn).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        status: 'unhealthy',
        message: 'Service Unavailable: Database is disconnected',
        database: {
          status: 'disconnected',
          readyState: 0,
          healthy: false,
        },
      })
    );
  });

  it('should return 503 Service Unavailable when database is connecting (readyState: 2)', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 2,
      configurable: true,
      writable: true,
    });

    await checkHealth(mockRequest as Request, mockResponse as Response, jest.fn());

    expect(statusFn).toHaveBeenCalledWith(503);
    expect(jsonFn).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        status: 'unhealthy',
        database: {
          status: 'connecting',
          readyState: 2,
          healthy: false,
        },
      })
    );
  });

  it('should return 503 Service Unavailable when database is disconnecting (readyState: 3)', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 3,
      configurable: true,
      writable: true,
    });

    await checkHealth(mockRequest as Request, mockResponse as Response, jest.fn());

    expect(statusFn).toHaveBeenCalledWith(503);
    expect(jsonFn).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        status: 'unhealthy',
        database: {
          status: 'disconnecting',
          readyState: 3,
          healthy: false,
        },
      })
    );
  });
});

