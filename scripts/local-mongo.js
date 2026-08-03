/**
 * Local MongoDB launcher for development.
 *
 * Starts a REAL `mongod` process (downloaded & managed by mongodb-memory-server)
 * on a fixed port with PERSISTENT on-disk storage, so it behaves like a locally
 * installed MongoDB service: data survives restarts and is shared by the API
 * server and the seed script.
 *
 * This is a development convenience only. In production (or whenever you set a
 * real MONGODB_URI such as a MongoDB Atlas `mongodb+srv://...` string), you do
 * NOT run this — the app connects directly to that database instead.
 *
 *   npm run mongo:local
 */
require('dotenv').config();
const net = require('net');
const path = require('path');
const fs = require('fs');
const { MongoMemoryServer } = require('mongodb-memory-server');

const PORT = Number(process.env.LOCAL_MONGO_PORT || 27017);
const DB_NAME = 'real_estate_marketplace';
const DATA_DIR = path.join(__dirname, '..', '.mongo-data');

const portInUse = (port) =>
  new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', (err) => resolve(err.code === 'EADDRINUSE'))
      .once('listening', () => tester.close(() => resolve(false)))
      .listen(port, '127.0.0.1');
  });

(async () => {
  if (await portInUse(PORT)) {
    console.log(
      `[local-mongo] Port ${PORT} is already in use — assuming a MongoDB is already running there. Nothing to do.`
    );
    process.exit(0);
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });

  console.log('[local-mongo] Starting local MongoDB (first run downloads the mongod binary, please wait)...');

  let mongod;
  try {
    mongod = await MongoMemoryServer.create({
      instance: {
        port: PORT,
        dbName: DB_NAME,
        dbPath: DATA_DIR,
        storageEngine: 'wiredTiger', // persistent storage (NOT ephemeral)
      },
    });
  } catch (err) {
    console.error(`[local-mongo] Failed to start: ${err.message}`);
    process.exit(1);
  }

  const uri = mongod.getUri();
  console.log(`[local-mongo] MongoDB is ready and persisting to ${DATA_DIR}`);
  console.log(`[local-mongo] URI: ${uri}`);
  console.log(`[local-mongo] App connection string: mongodb://localhost:${PORT}/${DB_NAME}`);
  console.log('[local-mongo] Leave this process running. Press Ctrl+C to stop.');

  const shutdown = async (signal) => {
    console.log(`\n[local-mongo] Received ${signal}, stopping MongoDB...`);
    try {
      await mongod.stop({ doCleanup: false, force: false }); // keep data on disk
    } catch (_) {
      /* ignore */
    }
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
})();
