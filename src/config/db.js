const mongoose = require('mongoose');

let printedHint = false;

const printHint = () => {
  if (printedHint) return;
  printedHint = true;
  console.error('[MongoDB] The API server is up, but database-backed routes will buffer/fail until MongoDB is reachable.');
  console.error('[MongoDB] For local development run `npm run mongo:local` (starts a persistent local MongoDB),');
  console.error('[MongoDB] or set MONGODB_URI to a MongoDB Atlas connection string (mongodb+srv://...).');
};

const connectDB = async (retries = 0) => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    // Cap exponential backoff at 30s; keep retrying so the server self-heals
    // the moment a database becomes reachable (no manual restart needed).
    const delay = Math.min(30000, 2000 * 2 ** retries);
    console.error(`\n[MongoDB] Connection failed: ${err.message}`);
    printHint();
    console.error(`[MongoDB] Retrying in ${Math.round(delay / 1000)}s...\n`);
    setTimeout(() => connectDB(retries + 1), delay);
  }
};

// Surface connection lifecycle so transient drops are visible in dev.
mongoose.connection.on('disconnected', () => console.warn('[MongoDB] Disconnected'));
mongoose.connection.on('reconnected', () => console.log('[MongoDB] Reconnected'));

module.exports = connectDB;
