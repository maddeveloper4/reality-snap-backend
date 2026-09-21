import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { hasPermission, DEFAULT_ROLE_PERMISSIONS } from '../../src/constants/permissions.constant';
import { requirePermission, requireAnyPermission } from '../../src/middlewares/auth.middleware';
import { Role } from '../../src/modules/role/role.model';
import { RoleService } from '../../src/modules/role/role.service';
import { User } from '../../src/modules/user/user.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/role/role.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/admin/audit-log.model', () => ({
  AuditLog: { create: jest.fn().mockResolvedValue({}) },
}));

describe('Unit: Dynamic RBAC & Permissions System', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Permissions Constant & Matching Logic', () => {
    it('should grant access to wildcard super administrator (*)', () => {
      expect(hasPermission(['*'], 'users:read')).toBe(true);
      expect(hasPermission(['*'], 'properties:delete')).toBe(true);
      expect(hasPermission(['*'], 'anything:unknown')).toBe(true);
    });

    it('should grant access to exact permission match', () => {
      const perms = ['users:read', 'properties:edit'];
      expect(hasPermission(perms, 'users:read')).toBe(true);
      expect(hasPermission(perms, 'properties:edit')).toBe(true);
      expect(hasPermission(perms, 'users:delete')).toBe(false);
    });

    it('should grant access to resource-level wildcards (e.g. users:*)', () => {
      const perms = ['users:*', 'properties:read'];
      expect(hasPermission(perms, 'users:read')).toBe(true);
      expect(hasPermission(perms, 'users:delete')).toBe(true);
      expect(hasPermission(perms, 'users:ban')).toBe(true);
      expect(hasPermission(perms, 'properties:delete')).toBe(false);
    });

    it('should have standard system permissions mapped for all core roles', () => {
      expect(DEFAULT_ROLE_PERMISSIONS.admin).toContain('*');
      expect(DEFAULT_ROLE_PERMISSIONS.buyer).toContain('properties:read');
      expect(DEFAULT_ROLE_PERMISSIONS.owner).toContain('properties:create');
      expect(DEFAULT_ROLE_PERMISSIONS.agent).toContain('agents:edit');
      expect(DEFAULT_ROLE_PERMISSIONS.builder).toContain('projects:create');
      expect(DEFAULT_ROLE_PERMISSIONS.vendor).toContain('services:manage');
    });
  });

  describe('Authorization Middleware (requirePermission & requireAnyPermission)', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let mockNext: jest.MockedFunction<NextFunction>;

    beforeEach(() => {
      mockReq = {};
      mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      mockNext = jest.fn();
    });

    it('should reject unauthenticated requests with 401', async () => {
      mockReq.user = undefined;
      const middleware = requirePermission('users:read');

      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
      const error = mockNext.mock.calls[0][0] as unknown as AppError;
      expect(error.statusCode).toBe(401);
    });

    it('should grant access if user has admin role slug', async () => {
      mockReq.user = {
        id: '123',
        email: 'admin@mailinator.com',
        role: 'admin',
        permissions: [],
      };

      const middleware = requirePermission('users:delete');
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should grant access if user permissions array contains the permission', async () => {
      mockReq.user = {
        id: '123',
        email: 'moderator@mailinator.com',
        role: 'moderator',
        permissions: ['properties:verify'],
      };

      const middleware = requirePermission('properties:verify');
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny access (403) if user lacks permission', async () => {
      mockReq.user = {
        id: '123',
        email: 'buyer@mailinator.com',
        role: 'buyer',
        permissions: ['properties:read'],
      };

      const middleware = requirePermission('users:delete');
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
      const error = mockNext.mock.calls[0][0] as unknown as AppError;
      expect(error.statusCode).toBe(403);
      expect(error.message).toContain("Missing required permission 'users:delete'");
    });

    it('should support requireAnyPermission when user holds at least one permission', async () => {
      mockReq.user = {
        id: '123',
        email: 'editor@mailinator.com',
        role: 'content-editor',
        permissions: ['content:read', 'content:write'],
      };

      const middleware = requireAnyPermission('content:delete', 'content:write');
      await middleware(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe('RoleService Business Logic', () => {
    it('should prevent deletion of built-in system roles', async () => {
      const mockSystemRole: any = {
        _id: new Types.ObjectId(),
        name: 'Buyer',
        slug: 'buyer',
        isSystem: true,
      };

      (Role.findById as jest.Mock).mockResolvedValue(mockSystemRole);

      await expect(RoleService.deleteRole(mockSystemRole._id.toString())).rejects.toThrow(
        'Default system roles cannot be deleted'
      );
    });

    it('should prevent deletion of custom roles currently assigned to users', async () => {
      const mockCustomRole: any = {
        _id: new Types.ObjectId(),
        name: 'Custom Moderator',
        slug: 'custom-moderator',
        isSystem: false,
      };

      (Role.findById as jest.Mock).mockResolvedValue(mockCustomRole);
      (User.countDocuments as jest.Mock).mockResolvedValue(3);

      await expect(RoleService.deleteRole(mockCustomRole._id.toString())).rejects.toThrow(
        'currently assigned to 3 user(s)'
      );
    });

    it('should assign a role to a user and update user document', async () => {
      const mockRole: any = {
        _id: new Types.ObjectId(),
        name: 'Listing Moderator',
        slug: 'listing-moderator',
      };
      const mockUser: any = {
        _id: new Types.ObjectId(),
        name: 'Jane Doe',
        email: 'jane@mailinator.com',
        role: 'buyer',
        save: jest.fn().mockResolvedValue(true),
      };

      (Role.findById as jest.Mock).mockResolvedValue(mockRole);
      (User.findById as jest.Mock).mockResolvedValue(mockUser);

      const result = await RoleService.assignRoleToUser(
        mockUser._id.toString(),
        mockRole._id.toString(),
        '650000000000000000000001'
      );

      expect(mockUser.role).toEqual(mockRole._id);
      expect(mockUser.save).toHaveBeenCalled();
      expect(result.message).toContain("Assigned role 'Listing Moderator' to user 'Jane Doe'");
    });
  });
});
