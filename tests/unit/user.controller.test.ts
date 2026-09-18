import { Request, Response } from 'express';
import { getProfileController, updateProfileController } from '../../src/modules/user/user.controller';
import { UserService } from '../../src/modules/user/user.service';

jest.mock('../../src/modules/user/user.service');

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
          }),
        })
      );
    });
  });
});
