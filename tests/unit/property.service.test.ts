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
      (Property.findById as jest.Mock).mockReturnValue({ populate: populateMock });

      await expect(PropertyService.getPropertyById('nonexistent')).rejects.toThrow(AppError);
    });

    it('should return property if found', async () => {
      const fakeProp = { _id: 'prop123', title: 'Luxury Villa' };
      const populateMock = jest.fn().mockResolvedValue(fakeProp);
      (Property.findById as jest.Mock).mockReturnValue({ populate: populateMock });
      (Property.updateOne as jest.Mock).mockReturnValue({ exec: jest.fn() });

      const result = await PropertyService.getPropertyById('prop123');
      expect(result).toEqual(fakeProp);
    });
  });

  describe('compareProperties', () => {
    it('should throw error if less than 2 IDs are provided', async () => {
      await expect(PropertyService.compareProperties('prop1')).rejects.toThrow(AppError);
    });
  });

  describe('reportProperty', () => {
    it('should increment reportsCount on property', async () => {
      const fakeProp = {
        reportsCount: 0,
        save: jest.fn().mockResolvedValue(true),
      };
      (Property.findById as jest.Mock).mockResolvedValue(fakeProp);

      const result = await PropertyService.reportProperty('prop123', 'user123', { reason: 'Misleading price' });
      expect(fakeProp.reportsCount).toBe(1);
      expect(fakeProp.save).toHaveBeenCalled();
      expect(result.message).toContain('reported successfully');
    });
  });
});
