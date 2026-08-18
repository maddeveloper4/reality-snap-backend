import http from 'http';
import { AddressInfo } from 'net';
import ioClient, { Socket as ClientSocket } from 'socket.io-client';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import app from '../../src/app';
import { initSocketGateway, closeSocketGateway, emitAuctionBid, emitUserNotification } from '../../src/socket';
import { config } from '../../src/config';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { Property } from '../../src/modules/property/property.model';
import { Auction } from '../../src/modules/auction/auction.model';
import { AuctionRegistration } from '../../src/modules/auction/auction-registration.model';
import { User } from '../../src/modules/user/user.model';

describe('API & WebSocket Integration: Real-Time Broadcasts with MongoDB', () => {
  let server: http.Server;
  let port: number;
  let clientSocket: ClientSocket;
  let approvedUserToken: string;
  let approvedUserId: string;
  let unapprovedUserToken: string;
  let auctionId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Create Approved Buyer User
    const approvedUser = await User.create({
      name: 'Approved Bidder',
      email: 'approved.bidder@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    approvedUserId = approvedUser._id.toString();
    approvedUserToken = jwt.sign(
      { id: approvedUserId, email: approvedUser.email, role: approvedUser.role },
      config.jwt.secret,
      { expiresIn: '1h' }
    );

    // 2. Create Unapproved Buyer User
    const unapprovedUser = await User.create({
      name: 'Unapproved Bidder',
      email: 'unapproved.bidder@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    unapprovedUserToken = jwt.sign(
      { id: unapprovedUser._id.toString(), email: unapprovedUser.email, role: unapprovedUser.role },
      config.jwt.secret,
      { expiresIn: '1h' }
    );

    // 3. Create Seed Property
    const property = await Property.create({
      title: 'Luxury Villa for Live Auction',
      slug: 'luxury-villa-live-auction',
      description: 'Auction prime property in Jubilee Hills',
      price: 25000000,
      listingType: 'sale',
      propertyType: 'villa',
      status: 'available',
      owner: approvedUser._id,
      location: {
        type: 'Point',
        coordinates: [78.4012, 17.4325],
      },
      address: { locality: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana', country: 'India' },
      features: { bedrooms: 4, bathrooms: 4, areaSqFt: 3500 },
      media: [{ url: 'https://example.com/auction-villa.jpg', order: 1 }],
    });

    // 4. Create Auction
    const auction = await Auction.create({
      property: property._id,
      title: 'Grand Villa Live Bidding Event',
      startingBid: 20000000,
      minBidIncrement: 500000,
      currentHighestBid: 20000000,
      status: 'active',
      startTime: new Date(Date.now() - 3600000),
      endTime: new Date(Date.now() + 86400000),
    });
    auctionId = auction._id.toString();

    // 5. Create Approved Auction Registration for approvedUser
    await AuctionRegistration.create({
      auction: auction._id,
      user: approvedUser._id,
      depositPaid: true,
      status: 'approved',
    });

    // 6. Start HTTP & Socket Gateway Server
    server = http.createServer(app);
    initSocketGateway(server);

    await new Promise<void>((resolve) => {
      server.listen(0, () => {
        const address = server.address() as AddressInfo;
        port = address.port;
        resolve();
      });
    });
  }, 120000);

  afterAll(async () => {
    if (clientSocket && clientSocket.connected) {
      clientSocket.disconnect();
    }
    await closeSocketGateway();
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await TestMongoContainer.disconnect();
  });


  afterEach(() => {
    if (clientSocket && clientSocket.connected) {
      clientSocket.disconnect();
    }
  });

  it('should reject unapproved bidder from joining live auction room with 403', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: unapprovedUserToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.emit('auction:join', { auctionId });

      clientSocket.on('auction:error', (err) => {
        expect(err.code).toBe(403);
        expect(err.message).toContain('Approved auction registration is required');
        done();
      });
    });
  });

  it('should allow approved bidder to join auction room and receive live bid broadcasts', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: approvedUserToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.emit('auction:join', { auctionId });

      clientSocket.on('auction:joined', (joinedEvent) => {
        expect(joinedEvent.success).toBe(true);
        expect(joinedEvent.auctionId).toBe(auctionId);

        setTimeout(() => {
          emitAuctionBid(auctionId, {
            auctionId,
            currentHighestBid: 25000000,
            highestBidder: approvedUserId,
            updatedAt: new Date().toISOString(),
          });
        }, 50);
      });

      clientSocket.on('auction:new_bid', (bidEvent) => {
        expect(bidEvent.auctionId).toBe(auctionId);
        expect(bidEvent.currentHighestBid).toBe(25000000);
        expect(bidEvent.highestBidder).toBe(approvedUserId);
        done();
      });
    });
  });

  it('should receive real-time notification push event via Socket', (done) => {
    clientSocket = ioClient(`http://localhost:${port}`, {
      auth: { token: approvedUserToken },
      transports: ['websocket'],
    });

    clientSocket.on('connect', () => {
      clientSocket.on('notification:new', (notification) => {
        expect(notification.title).toBe('Auction Outbid Alert');
        expect(notification.type).toBe('auction');
        done();
      });

      setTimeout(() => {
        emitUserNotification(approvedUserId, {
          _id: '707f1f77bcf86cd799439077',
          title: 'Auction Outbid Alert',
          message: 'You have been outbid on auction event.',
          type: 'auction',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }, 50);
    });
  });
});
