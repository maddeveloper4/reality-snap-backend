import http from 'http';
import app from './app';
import { config, connectDatabase, disconnectDatabase, connectRedis, disconnectRedis } from './config';
import { startScheduledJobs, stopScheduledJobs } from './jobs';
import { BackupCron } from './modules/backup';
import { initSocketGateway, closeSocketGateway } from './socket';
import { UserService } from './modules/user/user.service';

const startServer = async () => {
  // Connect to MongoDB & Redis
  await connectDatabase();
  await connectRedis();

  // Run non-blocking customId backfill for legacy/unmigrated users
  UserService.backfillAllMissingCustomIds().catch((err) => {
    console.error('[Server] Non-fatal customId auto-backfill error:', err);
  });

  // Start background jobs scheduler & backup cron
  startScheduledJobs();
  BackupCron.start();

  // Create HTTP Server & initialize Socket.IO Gateway
  const httpServer = http.createServer(app);
  initSocketGateway(httpServer);

  const server = httpServer.listen(config.app.port, () => {
    console.log(`[Server] Server running in ${config.env} mode on port ${config.app.port}`);
  });

  const gracefulShutdown = async (signal: string) => {
    console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);
    stopScheduledJobs();
    BackupCron.stop();
    await closeSocketGateway();
    server.close(async () => {
      console.log('[Server] HTTP server closed.');
      await disconnectDatabase();
      await disconnectRedis();
      process.exit(0);
    });

    // Force shutdown after 10s if connections linger
    setTimeout(() => {
      console.error('[Server] Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  process.on('unhandledRejection', (err: Error) => {
    console.error('[Server] Unhandled Promise Rejection:', err);
    server.close(() => process.exit(1));
  });
};

startServer();

