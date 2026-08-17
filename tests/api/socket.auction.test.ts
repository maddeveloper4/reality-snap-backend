import http from 'http';
import { AddressInfo } from 'net';
import ioClient, { Socket as ClientSocket } from 'socket.io-client';
import jwt from 'jsonwebtoken';
import app from '../../src/app';
import { initSocketGateway, closeSocketGateway } from '../../src/socket';
import { config } from '../../src/config';
import { AuctionService } from '../../src/modules/auction/auction.service';
import { NotificationService } from '../../src/modules/notification/notification.service';

// Mock dependencies for unit-level isolation in API test
jest.mock('../../src/modules/auction/auction.service');
jest.mock('../../src/modules/notification/notification.service');

describe('API & WebSocket Integration: Real-Time Broadcasts', () => {
  let server: http.Server;
  let port: number;
  let clientSocket: ClientSocket;
  let userToken: string;
  const userId = '507f1f77bcf86cd799439011';
  const auctionId = '607f1f77bcf86cd799439099';

  beforeAll((done) => {
    userToken = jwt.sign({ id: userId, role: 'buyer' }, config.jwt.secret, {
      expiresIn: '1h',
    });

    server = http.createServer(app);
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

  it('should receive real-time auction bid update via Socket when bid is placed', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: userToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      // Client joins auction room
      clientSocket.emit('auction:join', { auctionId });

      clientSocket.on('auction:new_bid', (bidEvent) => {
        expect(bidEvent.auctionId).toBe(auctionId);
        expect(bidEvent.currentHighestBid).toBe(250000);
        expect(bidEvent.highestBidder).toBe(userId);
        done();
      });

      // Simulate auction bid execution (which calls emitAuctionBid)
      setTimeout(async () => {
        const { emitAuctionBid } = await import('../../src/socket');
        emitAuctionBid(auctionId, {
          auctionId,
          currentHighestBid: 250000,
          highestBidder: userId,
          updatedAt: new Date().toISOString(),
        });
      }, 50);
    });
  });

  it('should receive real-time notification push event via Socket when notification is created', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: userToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.on('notification:new', (notification) => {
        expect(notification.title).toBe('Outbid Alert');
        expect(notification.type).toBe('auction');
        done();
      });

      setTimeout(async () => {
        const { emitUserNotification } = await import('../../src/socket');
        emitUserNotification(userId, {
          _id: '707f1f77bcf86cd799439077',
          title: 'Outbid Alert',
          message: 'You have been outbid on auction 607f1f77bcf86cd799439099',
          type: 'auction',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }, 50);
    });
  });
});
