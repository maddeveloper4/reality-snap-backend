import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../../utils';
import { isRedisHealthy } from '../../config/redis.config';

export const checkHealth = asyncHandler(async (_req: Request, res: Response) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const isDbConnected = dbState === 1;
  const redisHealthy = isRedisHealthy();
  const statusCode = isDbConnected ? 200 : 503;

  res.status(statusCode).json({
    success: isDbConnected,
    status: isDbConnected ? 'healthy' : 'unhealthy',
    message: isDbConnected ? 'Service is healthy' : 'Service Unavailable: Database is disconnected',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: "1.0.2",
    database: {
      status: dbStatusMap[dbState] || 'unknown',
      readyState: dbState,
      healthy: isDbConnected,
    },
    redis: {
      status: redisHealthy ? 'ready' : 'unavailable',
      healthy: redisHealthy,
    },
  });
});

