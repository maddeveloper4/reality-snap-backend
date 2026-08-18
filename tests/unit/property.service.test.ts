import { PropertyService } from '../../src/modules/property/property.service';
import { Property } from '../../src/modules/property/property.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/user/user.model');

describe('Unit: PropertyService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPropertyById', () => {
    it('should throw AppError 404 if property not found', async () => {
      const populateMock = jest.fn().mockResolvedValue(null);
      (Property.findOne as jest.Mock).mockReturnValue({ populate: populateMock });

      await expect(PropertyService.getPropertyById('507f1f77bcf86cd799439011')).rejects.toThrow(AppError);
    });

    it('should return property if found', async () => {
      const fakeProp = { _id: '507f1f77bcf86cd799439011', title: 'Luxury Villa' };
      const populateMock = jest.fn().mockResolvedValue(fakeProp);
      (Property.findOne as jest.Mock).mockReturnValue({ populate: populateMock });
      (Property.updateOne as jest.Mock).mockReturnValue({ exec: jest.fn() });

      const result = await PropertyService.getPropertyById('507f1f77bcf86cd799439011');
      expect(result).toEqual(fakeProp);
    });
  });

  describe('compareProperties', () => {
    it('should throw error if less than 2 IDs are provided', async () => {
      await expect(PropertyService.compareProperties('507f1f77bcf86cd799439011')).rejects.toThrow(AppError);
    });

    it('should throw error if invalid ObjectId string is provided', async () => {
      await expect(
        PropertyService.compareProperties('invalid1,invalid2')
      ).rejects.toThrow('One or more property IDs are invalid');
    });

    it('should throw error if more than 4 IDs are provided', async () => {
      const ids = '507f1f77bcf86cd799439011,507f1f77bcf86cd799439012,507f1f77bcf86cd799439013,507f1f77bcf86cd799439014,507f1f77bcf86cd799439015';
      await expect(PropertyService.compareProperties(ids)).rejects.toThrow(AppError);
    });
  });

  describe('reportProperty', () => {
    it('should increment reportsCount on property', async () => {
      const fakeProp = {
        reportsCount: 0,
        save: jest.fn().mockResolvedValue(true),
      };
      (Property.findById as jest.Mock).mockResolvedValue(fakeProp);

      const result = await PropertyService.reportProperty('507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', { reason: 'Misleading price' });
      expect(fakeProp.reportsCount).toBe(1);
      expect(fakeProp.save).toHaveBeenCalled();
      expect(result.message).toContain('reported successfully');
    });
  });
});
