import mongoose from 'mongoose';
import { withTransaction } from '../../src/utils/transaction.util';

describe('Unit: withTransaction ACID Utility (HIGH-04 / Item 10)', () => {
  let mockSession: any;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
      writable: true,
    });
    mockSession = {
      withTransaction: jest.fn().mockImplementation(async (cb: any) => cb()),
      endSession: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(mockSession);
  });

  it('should start session, execute callback with session, and end session on success', async () => {
    const mockCallback = jest.fn().mockResolvedValue({ status: 'completed' });

    const result = await withTransaction(mockCallback);

    expect(mongoose.startSession).toHaveBeenCalled();
    expect(mockSession.withTransaction).toHaveBeenCalled();
    expect(mockCallback).toHaveBeenCalledWith(mockSession);
    expect(mockSession.endSession).toHaveBeenCalled();
    expect(result).toEqual({ status: 'completed' });
  });

  it('should abort and end session when an unhandled error occurs', async () => {
    mockSession.withTransaction = jest.fn().mockRejectedValue(new Error('Transaction lock conflict'));

    const mockCallback = jest.fn();

    await expect(withTransaction(mockCallback)).rejects.toThrow('Transaction lock conflict');
    expect(mockSession.endSession).toHaveBeenCalled();
  });

  it('should gracefully fallback when MongoDB is standalone and transactions unsupported', async () => {
    mockSession.withTransaction = jest
      .fn()
      .mockRejectedValue(new Error('Transaction numbers are only allowed on a replica set member'));

    const mockCallback = jest.fn().mockResolvedValue({ fallback: true });

    const result = await withTransaction(mockCallback);

    expect(mockCallback).toHaveBeenCalledWith(mockSession);
    expect(mockSession.endSession).toHaveBeenCalled();
    expect(result).toEqual({ fallback: true });
  });

  it('should execute directly when not connected to live database (readyState !== 1)', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 0,
      configurable: true,
      writable: true,
    });

    const mockCallback = jest.fn().mockResolvedValue({ direct: true });
    const result = await withTransaction(mockCallback);

    expect(mongoose.startSession).not.toHaveBeenCalled();
    expect(mockCallback).toHaveBeenCalled();
    expect(result).toEqual({ direct: true });
  });
});
