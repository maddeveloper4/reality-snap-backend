import { JwtPayload } from 'jsonwebtoken';

export interface UserPayload extends JwtPayload {
  id: string;
  customId?: string;
  email: string;
  role: string;
  roleId?: string;
  permissions?: string[];
  name?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}
