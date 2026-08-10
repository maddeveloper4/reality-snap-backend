import app from './app';
import { config, connectDatabase, disconnectDatabase } from './config';

const startServer = async () => {
  // Connect to MongoDB
  await connectDatabase();

  const server = app.listen(config.app.port, () => {
    console.log(`[Server] Server running in ${config.env} mode on port ${config.app.port}`);
  });

  const gracefulShutdown = async (signal: string) => {
    console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);
    server.close(async () => {
      console.log('[Server] HTTP server closed.');
      await disconnectDatabase();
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
