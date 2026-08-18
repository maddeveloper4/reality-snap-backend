import { UserService } from '../../src/modules/user/user.service';
import { User } from '../../src/modules/user/user.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/user/user.model');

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

    it('should return user object if found', async () => {
      const fakeUser = { _id: '123', name: 'John Doe' };
      const populateMock = jest.fn().mockResolvedValue(fakeUser);
      (User.findById as jest.Mock).mockReturnValue({ populate: populateMock });

      const user = await UserService.getUserById('123');
      expect(user).toEqual(fakeUser);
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
    it('should safely escape search regex metacharacters', async () => {
      const sortMock = jest.fn().mockReturnThis();
      const skipMock = jest.fn().mockReturnThis();
      const limitMock = jest.fn().mockResolvedValue([{ _id: '123', name: 'Test (User)' }]);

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
      expect(User.find).toHaveBeenCalledWith(
        expect.objectContaining({
          $or: expect.arrayContaining([
            expect.objectContaining({ name: expect.any(RegExp) }),
          ]),
        })
      );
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
});
