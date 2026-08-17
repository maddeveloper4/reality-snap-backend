import { MongoDBContainer, StartedMongoDBContainer } from '@testcontainers/mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { exec } from 'child_process';

/**
 * Checks if Docker daemon is responsive within 2 seconds.
 */
function checkDockerAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    exec('docker info', { timeout: 2000 }, (error) => {
      resolve(!error);
    });
  });
}

export class TestMongoContainer {
  private static container: StartedMongoDBContainer | null = null;
  private static memoryServer: MongoMemoryServer | null = null;

  /**
   * Starts a MongoDB instance using Testcontainers (@testcontainers/mongodb)
   * if Docker daemon is active, or falls back to mongodb-memory-server.
   */
  static async start(): Promise<string> {
    if (this.container) {
      return this.container.getConnectionString() + '?directConnection=true';
    }
    if (this.memoryServer) {
      return this.memoryServer.getUri();
    }

    const hasDocker = await checkDockerAvailable();

    if (hasDocker) {
      try {
        const containerInstance = new MongoDBContainer('mongo:6.0');
        this.container = await containerInstance.start();
        return this.container.getConnectionString() + '?directConnection=true';
      } catch (err) {
        console.warn('[TestMongoContainer] Testcontainers failed to start, using mongodb-memory-server fallback.');
      }
    }

    // Fast fallback if Docker is not installed/running
    this.memoryServer = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 60000,
      },
      binary: {
        version: '6.0.5',
      },
    });
    return this.memoryServer.getUri();
  }

  /**
   * Starts MongoDB test database and connects Mongoose instance.
   */
  static async connect(): Promise<string> {
    const mongoUri = await this.start();
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
    return mongoUri;
  }

  /**
   * Cleans up all collections in the test database between test runs.
   */
  static async clearDatabase(): Promise<void> {
    if (mongoose.connection.readyState !== 0 && mongoose.connection.db) {
      const collections = mongoose.connection.collections;
      for (const key in collections) {
        await collections[key].deleteMany({});
      }
    }
  }

  /**
   * Disconnects Mongoose and stops the active container / server cleanly.
   */
  static async disconnect(): Promise<void> {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (this.container) {
      await this.container.stop();
      this.container = null;
    }
    if (this.memoryServer) {
      await this.memoryServer.stop();
      this.memoryServer = null;
    }
  }
}
