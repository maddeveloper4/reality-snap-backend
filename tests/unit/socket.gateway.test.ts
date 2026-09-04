import http from 'http';
import { AddressInfo } from 'net';
import ioClient, { Socket as ClientSocket } from 'socket.io-client';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import {
  initSocketGateway,
  closeSocketGateway,
  emitAuctionBid,
  emitUserNotification,
  emitChatMessage,
} from '../../src/socket';
import { config } from '../../src/config';
import { Auction } from '../../src/modules/auction/auction.model';
import { AuctionRegistration } from '../../src/modules/auction/auction-registration.model';
import { Conversation } from '../../src/modules/chat/chat.model';

jest.mock('../../src/modules/auction/auction.model');
jest.mock('../../src/modules/auction/auction-registration.model');
jest.mock('../../src/modules/chat/chat.model');

describe('Socket.IO Gateway Unit Tests', () => {
  let server: http.Server;
  let port: number;
  let validToken: string;
  let adminToken: string;
  const userId = new Types.ObjectId().toString();
  const adminId = new Types.ObjectId().toString();
  let clientSocket: ClientSocket;

  beforeAll((done) => {
    validToken = jwt.sign(
      { id: userId, email: 'socketuser@example.com', role: 'buyer' },
      config.jwt.secret,
      { expiresIn: '1h' }
    );

    adminToken = jwt.sign(
      { id: adminId, email: 'admin@example.com', role: 'admin' },
      config.jwt.secret,
      { expiresIn: '1h' }
    );

    server = http.createServer();
    initSocketGateway(server);
    server.listen(0, () => {
      const address = server.address() as AddressInfo;
      port = address.port;
      done();
    });
  });

  afterAll(async () => {
    if (clientSocket && clientSocket.connected) {
      clientSocket.disconnect();
    }
    await closeSocketGateway();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  afterEach(() => {
    if (clientSocket && clientSocket.connected) {
      clientSocket.disconnect();
    }
    jest.clearAllMocks();
  });

  it('should successfully connect with a valid JWT auth token', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: validToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      expect(clientSocket.connected).toBe(true);
      done();
    });
  });

  it('should reject connection when no auth token is provided', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      transports: ['websocket'],
    });

    clientSocket.on('connect_error', (err) => {
      expect(err.message).toContain('Authentication error: Token not provided');
      done();
    });
  });

  it('should reject connection with an invalid JWT token', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: 'invalid.jwt.token' },
      transports: ['websocket'],
    });

    clientSocket.on('connect_error', (err) => {
      expect(err.message).toContain('Authentication error: Invalid or expired token');
      done();
    });
  });

  it('should reject auction:join if user does not have approved registration (403)', (done) => {
    const auctionId = new Types.ObjectId().toString();

    (Auction.findById as jest.Mock).mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: auctionId,
        property: { owner: new Types.ObjectId().toString() },
      }),
    });
    (AuctionRegistration.findOne as jest.Mock).mockResolvedValue(null);

    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: validToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.emit('auction:join', { auctionId });

      clientSocket.on('auction:error', (error) => {
        expect(error.code).toBe(403);
        expect(error.message).toContain('Approved auction registration is required');
        done();
      });
    });
  });

  it('should allow joining an auction room when bidder has approved registration', (done) => {
    const auctionId = new Types.ObjectId().toString();

    (Auction.findById as jest.Mock).mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: auctionId,
        property: { owner: new Types.ObjectId().toString() },
      }),
    });
    (AuctionRegistration.findOne as jest.Mock).mockResolvedValue({
      status: 'approved',
    });

    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: validToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.emit('auction:join', { auctionId });

      clientSocket.on('auction:joined', (data) => {
        expect(data.success).toBe(true);
        expect(data.auctionId).toBe(auctionId);

        // Small delay to ensure room registration before broadcast
        setTimeout(() => {
          emitAuctionBid(auctionId, {
            auctionId,
            currentHighestBid: 150000,
            highestBidder: userId,
            updatedAt: new Date().toISOString(),
          });
        }, 50);
      });

      clientSocket.on('auction:new_bid', (payload) => {
        expect(payload.auctionId).toBe(auctionId);
        expect(payload.currentHighestBid).toBe(150000);
        expect(payload.highestBidder).toBe(userId);
        done();
      });
    });
  });

  it('should allow admin to join auction room directly without registration check', (done) => {
    const auctionId = new Types.ObjectId().toString();

    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: adminToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.emit('auction:join', { auctionId });

      clientSocket.on('auction:joined', (data) => {
        expect(data.success).toBe(true);
        expect(data.auctionId).toBe(auctionId);
        done();
      });
    });
  });

  it('should allow chat:join for conversation participants and deliver messages', (done) => {
    const convId = new Types.ObjectId().toString();

    (Conversation.exists as jest.Mock).mockResolvedValue(true);

    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: validToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.emit('chat:join', { conversationId: convId });

      clientSocket.on('chat:joined', (data) => {
        expect(data.success).toBe(true);

        setTimeout(() => {
          emitChatMessage(convId, {
            content: 'Hello via socket!',
            sender: userId,
          });
        }, 50);
      });

      clientSocket.on('chat:new_message', (payload) => {
        expect(payload.content).toBe('Hello via socket!');
        done();
      });
    });
  });

  it('should push notification events to authenticated user socket room', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: validToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.on('notification:new', (payload) => {
        expect(payload.title).toBe('Auction Won');
        expect(payload.message).toBe('Congratulations! You won the auction.');
        done();
      });

      setTimeout(() => {
        emitUserNotification(userId, {
          title: 'Auction Won',
          message: 'Congratulations! You won the auction.',
          type: 'auction',
        });
      }, 50);
    });
  });

  describe('Horizontal Clustering with Redis Adapter (HIGH-01)', () => {
    it('should initialize socket gateway with redis adapter when redis is healthy', () => {
      const mockDuplicate = jest.fn().mockReturnValue({
        quit: jest.fn().mockResolvedValue(true),
        disconnect: jest.fn(),
      });
      const mockRedis = {
        duplicate: mockDuplicate,
      };

      const testHttpServer = http.createServer();
      const redisConfig = require('../../src/config/redis.config');
      jest.spyOn(redisConfig, 'getRedis').mockReturnValue(mockRedis as any);
      jest.spyOn(redisConfig, 'isRedisHealthy').mockReturnValue(true);

      const gateway = initSocketGateway(testHttpServer);
      expect(gateway).toBeDefined();
      expect(mockDuplicate).toHaveBeenCalledTimes(2);
    });
  });
});

