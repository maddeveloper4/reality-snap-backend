import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils';
import { config } from '../config';
import { UserPayload } from '../types/express';

import { Role } from '../modules/role/role.model';
import { hasPermission } from '../constants/permissions.constant';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return next(new AppError('Authentication required. Please log in.', 401));
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret) as UserPayload;
    req.user = decoded;
    next();
  } catch (error) {
    return next(new AppError('Invalid or expired authentication token', 401));
  }
};

export const authorizeRoles = (...allowedRoles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (req.user.role === 'admin' || allowedRoles.includes(req.user.role)) {
      return next();
    }

    return next(
      new AppError(`Access forbidden: user role '${req.user.role}' is not authorized`, 403)
    );
  };
};

export const authorize = authorizeRoles;

/**
 * Enforces a specific granular permission on a route (e.g. 'users:read', 'properties:verify').
 * Allows wildcard '*' and admin bypass.
 */
export const requirePermission = (requiredPermission: string) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    // 1. Fast in-memory check via verified JWT payload
    if (req.user.role === 'admin' || hasPermission(req.user.permissions, requiredPermission)) {
      return next();
    }

    // 2. Real-time DB lookup fallback (handles newly assigned permissions before token refresh)
    try {
      const roleId = req.user.roleId;
      let roleDoc: any = roleId ? await Role.findById(roleId).lean() : null;
      if (!roleDoc && req.user.role) {
        roleDoc = await Role.findOne({ slug: req.user.role }).lean();
      }

      if (roleDoc) {
        if (roleDoc.slug === 'admin' || hasPermission(roleDoc.permissions, requiredPermission)) {
          req.user.permissions = roleDoc.permissions;
          return next();
        }
      }
    } catch {
      // Ignore DB error, proceed to forbidden
    }

    return next(
      new AppError(`Forbidden: Missing required permission '${requiredPermission}'`, 403)
    );
  };
};

/**
 * Enforces that the user must have at least one of the provided permissions.
 */
export const requireAnyPermission = (...permissions: string[]) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (req.user.role === 'admin') {
      return next();
    }

    const userPerms = req.user.permissions || [];
    for (const perm of permissions) {
      if (hasPermission(userPerms, perm)) {
        return next();
      }
    }

    try {
      const roleId = req.user.roleId;
      let roleDoc: any = roleId ? await Role.findById(roleId).lean() : null;
      if (!roleDoc && req.user.role) {
        roleDoc = await Role.findOne({ slug: req.user.role }).lean();
      }

      if (roleDoc) {
        if (roleDoc.slug === 'admin') {
          return next();
        }
        for (const perm of permissions) {
          if (hasPermission(roleDoc.permissions, perm)) {
            req.user.permissions = roleDoc.permissions;
            return next();
          }
        }
      }
    } catch {
      // Ignore DB error, proceed to forbidden
    }

    return next(
      new AppError(`Forbidden: Requires at least one of permissions [${permissions.join(', ')}]`, 403)
    );
  };
};

export const optionalAuth = (req: Request, _res: Response, next: NextFunction): void => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as UserPayload;
      req.user = decoded;
    } catch {
      // Ignore token errors for optional auth
    }
  }

  next();
};

