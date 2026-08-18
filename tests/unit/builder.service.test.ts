import { BuilderService } from '../../src/modules/builder/builder.service';
import { Builder } from '../../src/modules/builder/builder.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/builder/builder.model');

describe('Unit: BuilderService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createBuilder', () => {
    it('should create builder with generated slug', async () => {
      const validUserId = '507f1f77bcf86cd799439011';
      const mockCreated = {
        _id: 'builder123',
        name: 'Prestige Group',
        slug: 'prestige-group-abc1',
      };
      (Builder.create as jest.Mock).mockResolvedValue(mockCreated);

      const result = await BuilderService.createBuilder(validUserId, {
        name: 'Prestige Group',
        city: 'Bangalore',
      });


      expect(Builder.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Prestige Group',
          city: 'Bangalore',
          owner: expect.anything(),
        })
      );
      expect(result).toEqual(mockCreated);
    });
  });

  describe('deleteBuilder', () => {
    it('should throw 404 if builder not found', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        BuilderService.deleteBuilder('nonexistent', 'user123', 'builder')
      ).rejects.toThrow(AppError);
    });

    it('should throw 403 if user is neither owner nor admin', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: 'builder123',
        owner: 'otherUser',
      });

      await expect(
        BuilderService.deleteBuilder('builder123', 'user123', 'builder')
      ).rejects.toThrow(AppError);
    });

    it('should delete builder if user is owner', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: 'builder123',
        owner: 'user123',
      });
      (Builder.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      const result = await BuilderService.deleteBuilder('builder123', 'user123', 'builder');
      expect(result.message).toContain('deleted successfully');
      expect(Builder.deleteOne).toHaveBeenCalledWith({ _id: 'builder123' });
    });
  });

  describe('verifyBuilder', () => {
    it('should toggle verification status', async () => {
      const mockBuilder = {
        _id: 'builder123',
        isVerified: false,
        save: jest.fn().mockResolvedValue(true),
      };
      (Builder.findById as jest.Mock).mockResolvedValue(mockBuilder);

      const result = await BuilderService.verifyBuilder('builder123', true, 'admin123');
      expect(mockBuilder.isVerified).toBe(true);
      expect(mockBuilder.save).toHaveBeenCalled();
      expect(result.isVerified).toBe(true);
    });
  });
});
