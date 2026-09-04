import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { config, socketCorsOptions } from '../config';
import { getRedis, isRedisHealthy } from '../config/redis.config';
import { Auction } from '../modules/auction/auction.model';
import { AuctionRegistration } from '../modules/auction/auction-registration.model';
import { Conversation } from '../modules/chat/chat.model';

import { logger } from '../config/logger.config';
import Redis from 'ioredis';

export interface AuthenticatedSocket extends Socket {
  data: {
    user?: {
      id: string;
      email?: string;
      role?: string;
    };
  };
}

let io: Server | null = null;
let adapterPubClient: Redis | null = null;
let adapterSubClient: Redis | null = null;

export const initSocketGateway = (httpServer: HttpServer): Server => {
  io = new Server(httpServer, {
    cors: socketCorsOptions,
    path: '/socket.io',
  });

  // Attach Redis pub/sub adapter for horizontal cluster scaling when Redis is enabled
  const redis = getRedis();
  if (redis && isRedisHealthy()) {
    try {
      adapterPubClient = redis.duplicate({
        lazyConnect: false,
        enableOfflineQueue: true,
        maxRetriesPerRequest: null,
      });
      adapterSubClient = redis.duplicate({
        lazyConnect: false,
        enableOfflineQueue: true,
        maxRetriesPerRequest: null,
      });

      adapterPubClient.on('error', (err: any) => {
        logger.warn({ err: err.message }, '[Socket.IO Redis Adapter] pubClient error');
      });
      adapterSubClient.on('error', (err: any) => {
        logger.warn({ err: err.message }, '[Socket.IO Redis Adapter] subClient error');
      });

      io.adapter(createAdapter(adapterPubClient, adapterSubClient));
      logger.info('[Socket.IO] Redis cluster pub/sub adapter attached successfully');
    } catch (err: any) {
      logger.warn({ err: err.message }, '[Socket.IO] Failed to attach Redis adapter; using default in-memory adapter');
    }
  } else {
    logger.info('[Socket.IO] Running with default in-memory adapter');
  }

  // JWT Authentication middleware for incoming connections
  io.use((socket: Socket, next) => {
    try {
      const authHeader = socket.handshake.headers.authorization;
      const authToken = socket.handshake.auth?.token;

      let token: string | undefined;

      if (authToken) {
        token = authToken;
      } else if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      }

      if (!token) {
        return next(new Error('Authentication error: Token not provided'));
      }

      const decoded = jwt.verify(token, config.jwt.secret) as {
        id: string;
        email?: string;
        role?: string;
      };

      socket.data.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
      };

      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.data.user?.id;
    if (userId) {
      // Auto-join personal notification room
      socket.join(`user:${userId}`);
    }

    // Handle joining live auction rooms safely with strict authorization
    socket.on(
      'auction:join',
      async (data: { auctionId: string }, callback?: (response: any) => void) => {
        try {
          if (!data?.auctionId || !Types.ObjectId.isValid(data.auctionId)) {
            socket.emit('auction:error', { message: 'Invalid auction ID format', code: 400 });
            if (typeof callback === 'function') {
              callback({ success: false, message: 'Invalid auction ID format' });
            }
            return;
          }

          const userRole = socket.data.user?.role;
          const currentUserId = socket.data.user?.id;

          // Admin override: admins can monitor any auction
          if (userRole === 'admin') {
            socket.join(`auction:${data.auctionId}`);
            socket.emit('auction:joined', { auctionId: data.auctionId, success: true });
            if (typeof callback === 'function') {
              callback({ success: true, auctionId: data.auctionId });
            }
            return;
          }

          const auction = await Auction.findById(data.auctionId).populate({
            path: 'property',
            select: 'owner',
          });

          if (!auction) {
            socket.emit('auction:error', { message: 'Auction not found', code: 404 });
            if (typeof callback === 'function') {
              callback({ success: false, message: 'Auction not found' });
            }
            return;
          }

          // Property owners can monitor their own property auctions
          const isOwner = (auction.property as any)?.owner?.toString() === currentUserId;
          if (isOwner) {
            socket.join(`auction:${data.auctionId}`);
            socket.emit('auction:joined', { auctionId: data.auctionId, success: true });
            if (typeof callback === 'function') {
              callback({ success: true, auctionId: data.auctionId });
            }
            return;
          }

          // Bidders require approved registration
          const registration = await AuctionRegistration.findOne({
            auction: new Types.ObjectId(data.auctionId),
            user: new Types.ObjectId(currentUserId),
            status: 'approved',
          });

          if (!registration) {
            socket.emit('auction:error', {
              message: 'Approved auction registration is required to join live bidding room',
              code: 403,
            });
            if (typeof callback === 'function') {
              callback({
                success: false,
                message: 'Approved auction registration is required to join live bidding room',
              });
            }
            return;
          }

          socket.join(`auction:${data.auctionId}`);
          socket.emit('auction:joined', { auctionId: data.auctionId, success: true });
          if (typeof callback === 'function') {
            callback({ success: true, auctionId: data.auctionId });
          }
        } catch (err: any) {
          socket.emit('auction:error', {
            message: err?.message || 'Failed to join auction room',
            code: 500,
          });
          if (typeof callback === 'function') {
            callback({ success: false, message: err?.message || 'Failed to join auction room' });
          }
        }
      }
    );

    // Handle leaving live auction rooms
    socket.on('auction:leave', (data: { auctionId: string }) => {
      if (data?.auctionId) {
        socket.leave(`auction:${data.auctionId}`);
      }
    });

    // Handle joining chat conversation rooms
    socket.on(
      'chat:join',
      async (data: { conversationId: string }, callback?: (response: any) => void) => {
        try {
          if (!data?.conversationId || !Types.ObjectId.isValid(data.conversationId)) {
            socket.emit('chat:error', { message: 'Invalid conversation ID', code: 400 });
            if (typeof callback === 'function') {
              callback({ success: false, message: 'Invalid conversation ID' });
            }
            return;
          }

          const currentUserId = socket.data.user?.id;
          const isParticipant = await Conversation.exists({
            _id: new Types.ObjectId(data.conversationId),
            participants: new Types.ObjectId(currentUserId),
          });

          if (!isParticipant && socket.data.user?.role !== 'admin') {
            socket.emit('chat:error', {
              message: 'You are not a participant in this conversation',
              code: 403,
            });
            if (typeof callback === 'function') {
              callback({
                success: false,
                message: 'You are not a participant in this conversation',
              });
            }
            return;
          }

          socket.join(`chat:${data.conversationId}`);
          socket.emit('chat:joined', { conversationId: data.conversationId, success: true });
          if (typeof callback === 'function') {
            callback({ success: true, conversationId: data.conversationId });
          }
        } catch (err: any) {
          socket.emit('chat:error', {
            message: err?.message || 'Failed to join chat room',
            code: 500,
          });
          if (typeof callback === 'function') {
            callback({ success: false, message: err?.message || 'Failed to join chat room' });
          }
        }
      }
    );

    // Handle leaving chat conversation rooms
    socket.on('chat:leave', (data: { conversationId: string }) => {
      if (data?.conversationId) {
        socket.leave(`chat:${data.conversationId}`);
      }
    });

    socket.on('disconnect', () => {
      // Connection cleanup handled automatically by Socket.io room eviction
    });
  });

  return io;
};

export const getIO = (): Server | null => {
  return io;
};

export const closeSocketGateway = async (): Promise<void> => {
  if (adapterPubClient) {
    try {
      if (typeof adapterPubClient.quit === 'function') await adapterPubClient.quit();
    } catch {
      if (typeof adapterPubClient.disconnect === 'function') adapterPubClient.disconnect();
    }
    adapterPubClient = null;
  }
  if (adapterSubClient) {
    try {
      if (typeof adapterSubClient.quit === 'function') await adapterSubClient.quit();
    } catch {
      if (typeof adapterSubClient.disconnect === 'function') adapterSubClient.disconnect();
    }
    adapterSubClient = null;
  }
  if (io) {
    await new Promise<void>((resolve) => {
      io!.close(() => {
        io = null;
        resolve();
      });
    });
  }
};

export const emitAuctionBid = (auctionId: string, payload: any): void => {
  if (io) {
    io.to(`auction:${auctionId}`).emit('auction:new_bid', payload);
  }
};

export const emitAuctionStatusUpdate = (auctionId: string, payload: any): void => {
  if (io) {
    io.to(`auction:${auctionId}`).emit('auction:status_change', payload);
  }
};

export const emitChatMessage = (conversationId: string, payload: any): void => {
  if (io) {
    io.to(`chat:${conversationId}`).emit('chat:new_message', payload);
  }
};

export const emitUserNotification = (userId: string, payload: any): void => {
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', payload);
  }
};
