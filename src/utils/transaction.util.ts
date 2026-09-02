import mongoose, { ClientSession } from 'mongoose';

/**
 * Executes a callback within a MongoDB multi-document ACID transaction session.
 * Automatically commits on success and aborts/rolls back on error.
 * Gracefully falls back if standalone MongoDB deployment does not support replica set transactions.
 */
export const withTransaction = async <T>(
  callback: (session: ClientSession | null) => Promise<T>
): Promise<T> => {
  // If not connected to a live MongoDB instance (e.g., unit tests mocking models), execute directly
  if (mongoose.connection.readyState !== 1) {
    return await callback(null as any);
  }

  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await callback(session);
    });
    return result;
  } catch (error: any) {
    // If running on standalone MongoDB without replica set (e.g. some CI / local test environments)
    if (
      error?.message?.includes('Transaction numbers are only allowed on a replica set member') ||
      error?.message?.includes('This MongoDB deployment does not support retryable writes') ||
      error?.code === 20 ||
      error?.codeName === 'IllegalOperation'
    ) {
      return await callback(session);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};
