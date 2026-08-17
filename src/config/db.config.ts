import mongoose from 'mongoose';
import { config } from './env.config';

export const connectDatabase = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(config.db.mongoUri);
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);

    mongoose.connection.on('error', (err) => {
      console.error(`[Database] MongoDB Connection Error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[Database] MongoDB Disconnected. Attempting to reconnect...');
    });
  } catch (error) {
    console.error(`[Database] Error connecting to MongoDB: ${error}`);
    process.exit(1);
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
  console.log('[Database] MongoDB connection closed');
};
