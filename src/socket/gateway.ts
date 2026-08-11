import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';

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

export const initSocketGateway = (httpServer: HttpServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: config.security.corsOrigin === '*' ? true : config.security.corsOrigin.split(','),
      credentials: true,
    },
    path: '/socket.io',
  });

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

    // Handle joining live auction rooms safely
    socket.on('auction:join', async (data: { auctionId: string }) => {
      if (data?.auctionId) {
        socket.join(`auction:${data.auctionId}`);
      }
    });

    // Handle leaving live auction rooms
    socket.on('auction:leave', (data: { auctionId: string }) => {
      if (data?.auctionId) {
        socket.leave(`auction:${data.auctionId}`);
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

export const emitUserNotification = (userId: string, payload: any): void => {
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', payload);
  }
};
