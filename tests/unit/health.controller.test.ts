import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { checkHealth } from '../../src/modules/health/health.controller';

describe('Unit: Health Controller', () => {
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
  });

  it('should return 200 with server status and database connection state', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
      writable: true,
    });

    await checkHealth(mockRequest as Request, mockResponse as Response, jest.fn());

    expect(statusFn).toHaveBeenCalledWith(200);
    expect(jsonFn).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        message: 'Server is running',
        database: {
          status: 'connected',
          readyState: 1,
        },
      })
    );
  });
});
