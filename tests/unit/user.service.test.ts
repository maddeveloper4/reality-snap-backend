import { UserService } from '../../src/modules/user/user.service';
import { User } from '../../src/modules/user/user.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Agent } from '../../src/modules/agent/agent.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { IdGeneratorService } from '../../src/services/id-generator.service';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/vendor/vendor.model');
jest.mock('../../src/modules/agent/agent.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/services/id-generator.service', () => ({
  IdGeneratorService: {
    getNextId: jest.fn().mockResolvedValue('BYR-10099'),
  },
}));

describe('Unit: UserService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getUserById', () => {
    it('should throw AppError 404 if user is not found', async () => {
      const populateMock = jest.fn().mockResolvedValue(null);
      (User.findById as jest.Mock).mockReturnValue({ populate: populateMock });

      await expect(UserService.getUserById('nonexistent')).rejects.toThrow(AppError);
    });

    it('should return user object if found and preserve existing customId', async () => {
      const fakeUser = { _id: '123', name: 'John Doe', role: 'buyer', customId: 'BYR-10001' };
      const populateMock = jest.fn().mockResolvedValue(fakeUser);
      (User.findById as jest.Mock).mockReturnValue({ populate: populateMock });

      const user = await UserService.getUserById('123');
      expect(user).toEqual(fakeUser);
      expect(user.customId).toBe('BYR-10001');
      expect(IdGeneratorService.getNextId).not.toHaveBeenCalled();
    });

    it('should automatically generate and persist customId if user is missing customId', async () => {
      const fakeUser: any = { _id: '123', name: 'John Doe', role: 'buyer' };
      const populateMock = jest.fn().mockResolvedValue(fakeUser);
      (User.findById as jest.Mock).mockReturnValue({ populate: populateMock });
      (User.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const user = await UserService.getUserById('123');
      expect(user.customId).toBe('BYR-10099');
      expect(IdGeneratorService.getNextId).toHaveBeenCalledWith('buyer');
      expect(User.updateOne).toHaveBeenCalledWith(
        { _id: '123' },
        { $set: { customId: 'BYR-10099' } }
      );
    });
  });

  describe('updateProfile', () => {
    it('should update name and phone when provided', async () => {
      const fakeUser = {
        name: 'Old Name',
        phone: '123',
        save: jest.fn().mockResolvedValue(true),
      };
      (User.findById as jest.Mock).mockResolvedValue(fakeUser);

      const updated = await UserService.updateProfile('123', { name: 'New Name' });
      expect(fakeUser.save).toHaveBeenCalled();
      expect(updated.name).toBe('New Name');
    });
  });

  describe('toggleSaveProperty', () => {
    it('should add propertyId to savedProperties if not present', async () => {
      const fakeUser = {
        savedProperties: [],
        save: jest.fn().mockResolvedValue(true),
      };
      (User.findById as jest.Mock).mockResolvedValue(fakeUser);

      const result = await UserService.toggleSaveProperty('123', '507f1f77bcf86cd799439011');
      expect(result.isSaved).toBe(true);
      expect(fakeUser.save).toHaveBeenCalled();
    });
  });

  describe('listUsersAdmin', () => {
    it('should safely escape search regex metacharacters and include customId in search', async () => {
      const sortMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockResolvedValue([{ _id: '123', name: 'Test (User)', customId: 'BYR-10001' }]);

      (User.find as jest.Mock).mockReturnValue({
        sort: sortMock,
        skip: skipMock,
        limit: limitMock,
      });
      (User.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await UserService.listUsersAdmin({
        page: 1,
        limit: 20,
        search: 'test.*+?(user)',
      });

      expect(result.users).toHaveLength(1);
      expect(result.users[0].customId).toBe('BYR-10001');
      expect(User.find).toHaveBeenCalledWith(
        expect.objectContaining({
          $or: expect.arrayContaining([
            expect.objectContaining({ name: expect.any(RegExp) }),
            expect.objectContaining({ customId: expect.any(RegExp) }),
          ]),
        })
      );
    });

    it('should lazy-backfill customId for any returned user that lacks one', async () => {
      const sortMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const userWithoutId: any = { _id: 'user-no-id', name: 'No ID User', role: 'buyer' };
      const limitMock = jest.fn().mockResolvedValue([userWithoutId]);

      (User.find as jest.Mock).mockReturnValue({
        sort: sortMock,
        skip: skipMock,
        limit: limitMock,
      });
      (User.countDocuments as jest.Mock).mockResolvedValue(1);
      (User.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const result = await UserService.listUsersAdmin({
        page: 1,
        limit: 20,
      });

      expect(result.users).toHaveLength(1);
      expect(result.users[0].customId).toBe('BYR-10099');
      expect(User.updateOne).toHaveBeenCalledWith(
        { _id: 'user-no-id' },
        { $set: { customId: 'BYR-10099' } }
      );
    });
  });

  describe('backfillAllMissingCustomIds', () => {
    it('should query users without customId and assign new IDs', async () => {
      const sortMock = jest.fn().mockResolvedValue([
        { _id: 'unmigrated-1', role: 'buyer' },
      ]);
      (User.find as jest.Mock).mockReturnValue({
        sort: sortMock,
      });
      (User.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });
      (Vendor.find as jest.Mock).mockResolvedValue([]);
      (Agent.find as jest.Mock).mockResolvedValue([]);
      (Builder.find as jest.Mock).mockResolvedValue([]);

      const stats = await UserService.backfillAllMissingCustomIds();
      expect(stats).toBeDefined();
      expect(stats.buyer).toBeGreaterThanOrEqual(1);
    });
  });

  describe('savedAddresses', () => {
    it('should throw 404 if user not found on getSavedAddresses', async () => {
      const selectMock = jest.fn().mockResolvedValue(null);
      (User.findById as jest.Mock).mockReturnValue({ select: selectMock });

      await expect(UserService.getSavedAddresses('123')).rejects.toThrow(AppError);
    });
  });

  describe('admin operations', () => {
    it('should set isBanned true on banUser', async () => {
      const fakeUser = {
        isBanned: false,
        save: jest.fn().mockResolvedValue(true),
      };
      (User.findById as jest.Mock).mockResolvedValue(fakeUser);

      const banned = await UserService.banUser('123', 'Violation of terms');
      expect(fakeUser.isBanned).toBe(true);
      expect(fakeUser.save).toHaveBeenCalled();
    });
  });

  describe('savedVendors', () => {
    const validVendorId = '507f1f77bcf86cd799439011';

    describe('saveVendor', () => {
      it('should throw 400 for invalid vendor ID', async () => {
        await expect(UserService.saveVendor('user123', 'invalid-id')).rejects.toThrow(AppError);
      });

      it('should throw 404 if vendor does not exist', async () => {
        (Vendor.exists as jest.Mock).mockResolvedValue(null);
        await expect(UserService.saveVendor('user123', validVendorId)).rejects.toThrow(AppError);
      });

      it('should add vendor to savedVendors using $addToSet', async () => {
        (Vendor.exists as jest.Mock).mockResolvedValue({ _id: validVendorId });
        (User.findByIdAndUpdate as jest.Mock).mockResolvedValue({ _id: 'user123' });

        const result = await UserService.saveVendor('user123', validVendorId);
        expect(result.message).toBe('Vendor saved successfully');
        expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
          'user123',
          expect.objectContaining({
            $addToSet: expect.any(Object),
          }),
          { new: true }
        );
      });
    });

    describe('unsaveVendor', () => {
      it('should throw 400 for invalid vendor ID', async () => {
        await expect(UserService.unsaveVendor('user123', 'invalid-id')).rejects.toThrow(AppError);
      });

      it('should pull vendor from savedVendors', async () => {
        (User.findByIdAndUpdate as jest.Mock).mockResolvedValue({ _id: 'user123' });

        const result = await UserService.unsaveVendor('user123', validVendorId);
        expect(result.message).toBe('Vendor removed from saved vendors');
        expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
          'user123',
          expect.objectContaining({
            $pull: expect.any(Object),
          }),
          { new: true }
        );
      });
    });

    describe('getSavedVendors', () => {
      it('should return populated vendors and filter out nulls/deleted vendors', async () => {
        const mockPopulate = jest.fn().mockResolvedValue({
          _id: 'user123',
          savedVendors: [
            { _id: validVendorId, name: 'Vendor One', category: 'interior_design' },
            null,
          ],
        });
        (User.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });

        const result = await UserService.getSavedVendors('user123');
        expect(result.vendors).toHaveLength(1);
        expect(result.vendors[0]._id).toBe(validVendorId);
      });

      it('should support pagination when query parameters are passed', async () => {
        const mockVendors = [
          { _id: 'vendor1', name: 'Vendor 1' },
          { _id: 'vendor2', name: 'Vendor 2' },
          { _id: 'vendor3', name: 'Vendor 3' },
        ];
        const mockPopulate = jest.fn().mockResolvedValue({
          _id: 'user123',
          savedVendors: mockVendors,
        });
        (User.findById as jest.Mock).mockReturnValue({ populate: mockPopulate });

        const result = await UserService.getSavedVendors('user123', { page: 2, limit: 2 });
        expect(result.vendors).toHaveLength(1);
        expect(result.vendors[0]._id).toBe('vendor3');
        expect(result.meta).toEqual(
          expect.objectContaining({
            page: 2,
            limit: 2,
            total: 3,
            totalPages: 2,
          })
        );
      });
    });
  });
});
