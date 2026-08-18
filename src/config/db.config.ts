import dns from 'dns';
import mongoose from 'mongoose';
import { config } from './env.config';

export const connectDatabase = async (): Promise<void> => {
  const setupEventListeners = () => {
    mongoose.connection.on('error', (err) => {
      console.error(`[Database] MongoDB Connection Error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[Database] MongoDB Disconnected. Attempting to reconnect...');
    });
  };

  try {
    const conn = await mongoose.connect(config.db.mongoUri);
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    setupEventListeners();
  } catch (error) {
    console.warn(`[Database] Initial MongoDB connection failed: ${error}`);
    console.log('[Database] Retrying with DNS fallback (8.8.8.8, 1.1.1.1)...');

    try {
      dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
      if (typeof dns.setDefaultResultOrder === 'function') {
        dns.setDefaultResultOrder('ipv4first');
      }

      const conn = await mongoose.connect(config.db.mongoUri);
      console.log(`[Database] MongoDB Connected (DNS fallback): ${conn.connection.host}`);
      setupEventListeners();
    } catch (fallbackError) {
      console.error(`[Database] Error connecting to MongoDB after DNS fallback: ${fallbackError}`);
      process.exit(1);
    }
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
  console.log('[Database] MongoDB connection closed');
};
