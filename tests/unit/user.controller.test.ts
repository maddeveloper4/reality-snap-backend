import { Request, Response } from 'express';
import {
  getProfileController,
  updateProfileController,
  listUsersAdminController,
  backfillCustomIdsController,
} from '../../src/modules/user/user.controller';
import { UserService } from '../../src/modules/user/user.service';

jest.mock('../../src/modules/user/user.service');
jest.mock('../../src/modules/user/kyc.model', () => ({
  KYCSubmission: {
    findOne: jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({ status: 'approved', docType: 'aadhaar' }),
      }),
    }),
  },
}));

describe('Unit: UserController Profile Endpoints', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    mockRes = {
      status: statusMock,
      json: jsonMock,
    };
  });

  describe('getProfileController', () => {
    it('should return 200 and include customId in data', async () => {
      mockReq = {
        user: { id: 'usr-123', role: 'buyer', email: 'buyer@example.com' } as any,
      };

      const mockUserDoc = {
        _id: 'usr-123',
        name: 'Rahul Sen',
        email: 'buyer@mailinator.com',
        role: 'buyer',
        customId: 'BYR-10001',
        toObject: jest.fn().mockReturnValue({
          _id: 'usr-123',
          name: 'Rahul Sen',
          email: 'buyer@mailinator.com',
          role: 'buyer',
          customId: 'BYR-10001',
          password: 'hashed-password',
        }),
      };

      (UserService.getUserById as jest.Mock).mockResolvedValue(mockUserDoc);

      await getProfileController(mockReq as Request, mockRes as Response, jest.fn());

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Profile retrieved successfully',
          data: expect.objectContaining({
            _id: 'usr-123',
            name: 'Rahul Sen',
            email: 'buyer@mailinator.com',
            role: 'buyer',
            customId: 'BYR-10001',
            kycStatus: 'approved',
          }),
        })
      );
      // Ensure password was stripped
      const responseData = jsonMock.mock.calls[0][0].data;
      expect(responseData.password).toBeUndefined();
      expect(responseData.customId).toBe('BYR-10001');
    });
  });

  describe('updateProfileController', () => {
    it('should return 200 and include customId when profile is updated', async () => {
      mockReq = {
        user: { id: 'usr-123', role: 'buyer', email: 'buyer@example.com' } as any,
        body: { name: 'Rahul Updated' },
      };

      const mockUserDoc = {
        _id: 'usr-123',
        name: 'Rahul Updated',
        email: 'buyer@mailinator.com',
        role: 'buyer',
        customId: 'BYR-10001',
        toObject: jest.fn().mockReturnValue({
          _id: 'usr-123',
          name: 'Rahul Updated',
          email: 'buyer@mailinator.com',
          role: 'buyer',
          customId: 'BYR-10001',
        }),
      };

      (UserService.updateProfile as jest.Mock).mockResolvedValue(mockUserDoc);

      await updateProfileController(mockReq as Request, mockRes as Response, jest.fn());

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Profile updated successfully',
          data: expect.objectContaining({
            customId: 'BYR-10001',
            name: 'Rahul Updated',
            kycStatus: 'approved',
          }),
        })
      );
    });
  });

  describe('listUsersAdminController', () => {
    it('should return 200 and ensure customId is present on each user in the list', async () => {
      mockReq = {
        query: { page: '1', limit: '10' } as any,
      };

      const mockUsers = [
        {
          _id: 'u1',
          name: 'User One',
          email: 'u1@example.com',
          customId: 'BYR-10001',
          toObject: () => ({
            _id: 'u1',
            name: 'User One',
            email: 'u1@example.com',
            customId: 'BYR-10001',
            password: 'secret',
          }),
        },
        {
          _id: 'u2',
          name: 'User Two',
          email: 'u2@example.com',
          customId: 'AGT-1001',
          toObject: () => ({
            _id: 'u2',
            name: 'User Two',
            email: 'u2@example.com',
            customId: 'AGT-1001',
            password: 'secret',
          }),
        },
      ];

      (UserService.listUsersAdmin as jest.Mock).mockResolvedValue({
        users: mockUsers,
        pagination: { total: 2, page: 1, limit: 10, pages: 1 },
      });

      await listUsersAdminController(mockReq as Request, mockRes as Response, jest.fn());

      expect(statusMock).toHaveBeenCalledWith(200);
      const resData = jsonMock.mock.calls[0][0].data;
      expect(resData.users).toHaveLength(2);
      expect(resData.users[0].customId).toBe('BYR-10001');
      expect(resData.users[0].password).toBeUndefined();
      expect(resData.users[1].customId).toBe('AGT-1001');
      expect(resData.users[1].password).toBeUndefined();
    });
  });

  describe('backfillCustomIdsController', () => {
    it('should trigger backfill and return 200 with stats', async () => {
      (UserService.backfillAllMissingCustomIds as jest.Mock).mockResolvedValue({
        buyer: 5,
        vendor: 2,
        agent: 1,
      });

      await backfillCustomIdsController(mockReq as Request, mockRes as Response, jest.fn());

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'Custom IDs backfilled successfully',
          data: { buyer: 5, vendor: 2, agent: 1 },
        })
      );
    });
  });
});
