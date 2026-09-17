import { JwtPayload } from 'jsonwebtoken';

export interface UserPayload extends JwtPayload {
  id: string;
  customId?: string;
  email: string;
  role: 'buyer' | 'agent' | 'owner' | 'builder' | 'vendor' | 'admin';
  name?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}
