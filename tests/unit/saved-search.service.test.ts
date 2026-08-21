import { SearchService } from '../../src/modules/search/search.service';
import { Property } from '../../src/modules/property/property.model';
import { SavedSearch } from '../../src/modules/search/saved-search.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/search/saved-search.model');

describe('Unit: Saved Searches & Property Comparison Service', () => {
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('compareProperties', () => {
    it('should throw AppError if fewer than 2 property IDs provided', async () => {
      await expect(
        SearchService.compareProperties(['prop1'])
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError if more than 4 property IDs provided', async () => {
      await expect(
        SearchService.compareProperties(['p1', 'p2', 'p3', 'p4', 'p5'])
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError if database finds fewer than 2 valid properties', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
      };
      // 3 populates in chain, then resolved value
      mockQuery.populate
        .mockReturnValueOnce(mockQuery)
        .mockReturnValueOnce(mockQuery)
        .mockResolvedValueOnce([{ _id: 'p1', title: 'Prop 1' }]);

      (Property.find as jest.Mock).mockReturnValue(mockQuery);

      await expect(
        SearchService.compareProperties(['p1', 'p2'])
      ).rejects.toThrow(AppError);
    });

    it('should return properties array when valid count provided', async () => {
      const mockProps = [
        { _id: 'p1', title: 'Prop 1', price: 1000000 },
        { _id: 'p2', title: 'Prop 2', price: 2000000 },
      ];

      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
      };
      mockQuery.populate
        .mockReturnValueOnce(mockQuery)
        .mockReturnValueOnce(mockQuery)
        .mockResolvedValueOnce(mockProps);

      (Property.find as jest.Mock).mockReturnValue(mockQuery);

      const result = await SearchService.compareProperties(['p1', 'p2']);
      expect(result).toEqual(mockProps);
    });
  });

  describe('SavedSearch CRUD operations', () => {
    it('should get saved searches for user sorted by createdAt desc', async () => {
      const mockSearches = [
        { _id: 's1', name: 'Hyderabad 3BHK' },
        { _id: 's2', name: 'Gachibowli Villas' },
      ];

      const mockSort = jest.fn().mockResolvedValue(mockSearches);
      (SavedSearch.find as jest.Mock).mockReturnValue({ sort: mockSort });

      const result = await SearchService.getSavedSearches(userId);

      expect(SavedSearch.find).toHaveBeenCalledWith({ user: userId });
      expect(mockSort).toHaveBeenCalledWith({ createdAt: -1 });
      expect(result).toEqual(mockSearches);
    });

    it('should create saved search for user', async () => {
      const mockCreated = {
        _id: 's1',
        user: userId,
        name: 'Villas under 2Cr',
        query: { propertyType: 'villa', maxPrice: 20000000 },
      };

      (SavedSearch.create as jest.Mock).mockResolvedValueOnce(mockCreated);

      const result = await SearchService.createSavedSearch(userId, {
        name: 'Villas under 2Cr',
        query: { propertyType: 'villa', maxPrice: 20000000 },
      });

      expect(SavedSearch.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: userId,
          name: 'Villas under 2Cr',
        })
      );
      expect(result).toEqual(mockCreated);
    });

    it('should update saved search if found', async () => {
      const mockUpdated = { _id: 's1', name: 'Updated Name' };
      (SavedSearch.findOneAndUpdate as jest.Mock).mockResolvedValueOnce(mockUpdated);

      const result = await SearchService.updateSavedSearch(userId, 's1', { name: 'Updated Name' });

      expect(SavedSearch.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 's1', user: userId },
        { name: 'Updated Name' },
        { new: true }
      );
      expect(result).toEqual(mockUpdated);
    });

    it('should throw 404 AppError when updating non-existent saved search', async () => {
      (SavedSearch.findOneAndUpdate as jest.Mock).mockResolvedValueOnce(null);

      await expect(
        SearchService.updateSavedSearch(userId, 'unknown', { name: 'Updated' })
      ).rejects.toThrow(AppError);
    });

    it('should delete saved search if found', async () => {
      (SavedSearch.findOneAndDelete as jest.Mock).mockResolvedValueOnce({ _id: 's1' });

      const result = await SearchService.deleteSavedSearch(userId, 's1');

      expect(SavedSearch.findOneAndDelete).toHaveBeenCalledWith({ _id: 's1', user: userId });
      expect(result).toBe(true);
    });

    it('should throw 404 AppError when deleting non-existent saved search', async () => {
      (SavedSearch.findOneAndDelete as jest.Mock).mockResolvedValueOnce(null);

      await expect(
        SearchService.deleteSavedSearch(userId, 'unknown')
      ).rejects.toThrow(AppError);
    });
  });
});
