import http from 'http';
import { AddressInfo } from 'net';
import ioClient, { Socket as ClientSocket } from 'socket.io-client';
import jwt from 'jsonwebtoken';
import { initSocketGateway, closeSocketGateway, emitAuctionBid, emitUserNotification } from '../../src/socket';
import { config } from '../../src/config';

describe('Socket.IO Gateway Unit Tests', () => {
  let server: http.Server;
  let port: number;
  let validToken: string;
  let userId: string;
  let clientSocket: ClientSocket;

  beforeAll((done) => {
    userId = '507f1f77bcf86cd799439011';
    validToken = jwt.sign({ id: userId, email: 'socketuser@example.com', role: 'buyer' }, config.jwt.secret, {
      expiresIn: '1h',
    });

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

  it('should allow joining an auction room and receive broadcast bids', (done) => {
    const auctionId = '607f1f77bcf86cd799439022';
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: validToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      // Join auction room
      clientSocket.emit('auction:join', { auctionId });

      clientSocket.on('auction:new_bid', (payload) => {
        expect(payload.auctionId).toBe(auctionId);
        expect(payload.currentHighestBid).toBe(150000);
        expect(payload.highestBidder).toBe(userId);
        done();
      });

      // Small delay to ensure socket room join is registered before emit
      setTimeout(() => {
        emitAuctionBid(auctionId, {
          auctionId,
          currentHighestBid: 150000,
          highestBidder: userId,
          updatedAt: new Date().toISOString(),
        });
      }, 50);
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
});
