import { SearchService } from '../../src/modules/search/search.service';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Agent } from '../../src/modules/agent/agent.model';
import { SavedSearch } from '../../src/modules/search/saved-search.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/vendor/vendor.model');
jest.mock('../../src/modules/agent/agent.model');
jest.mock('../../src/modules/search/saved-search.model');

describe('Unit: SearchService', () => {
  const validUserId = new Types.ObjectId().toString();
  const validPropertyId1 = new Types.ObjectId().toString();
  const validPropertyId2 = new Types.ObjectId().toString();
  const validPropertyId3 = new Types.ObjectId().toString();
  const validSavedSearchId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('globalSearch', () => {
    it('should search across all entity types when type is not specified', async () => {
      const mockProps = [{ _id: validPropertyId1, title: 'Luxury Villa' }];
      const mockProjects = [{ _id: 'proj1', name: 'Grand Residency' }];
      const mockBuilders = [{ _id: 'build1', name: 'Prestige Group' }];
      const mockVendors = [{ _id: 'vend1', name: 'Interior Masters' }];
      const mockAgents = [{ _id: 'agent1', agencyName: 'Prime Realty' }];

      const propertyFindMock = {
        select: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue(mockProps),
            }),
          }),
        }),
      };
      (Property.find as jest.Mock).mockReturnValue(propertyFindMock);

      const projectFindMock = {
        select: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue(mockProjects),
            }),
          }),
        }),
      };
      (Project.find as jest.Mock).mockReturnValue(projectFindMock);

      const builderFindMock = {
        select: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue(mockBuilders),
          }),
        }),
      };
      (Builder.find as jest.Mock).mockReturnValue(builderFindMock);

      const vendorFindMock = {
        select: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue(mockVendors),
          }),
        }),
      };
      (Vendor.find as jest.Mock).mockReturnValue(vendorFindMock);

      const agentFindMock = {
        populate: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue(mockAgents),
            }),
          }),
        }),
      };
      (Agent.find as jest.Mock).mockReturnValue(agentFindMock);

      const { results } = await SearchService.globalSearch('luxury');

      expect(results).toHaveProperty('properties', mockProps);
      expect(results).toHaveProperty('projects', mockProjects);
      expect(results).toHaveProperty('builders', mockBuilders);
      expect(results).toHaveProperty('vendors', mockVendors);
      expect(results).toHaveProperty('agents', mockAgents);
      expect(Property.find).toHaveBeenCalledTimes(1);
      expect(Project.find).toHaveBeenCalledTimes(1);
      expect(Builder.find).toHaveBeenCalledTimes(1);
      expect(Vendor.find).toHaveBeenCalledTimes(1);
      expect(Agent.find).toHaveBeenCalledTimes(1);
    });

    it('should only query properties when type is "properties"', async () => {
      const mockProps = [{ _id: validPropertyId1, title: 'Luxury Villa' }];
      const propertyFindMock = {
        select: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              skip: jest.fn().mockReturnValue({
                limit: jest.fn().mockResolvedValue(mockProps),
              }),
            }),
          }),
        }),
      };
      (Property.find as jest.Mock).mockReturnValue(propertyFindMock);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const { results, meta } = await SearchService.globalSearch('villa', 'properties');

      expect(results).toEqual({ properties: mockProps });
      expect(meta).toBeDefined();
      expect(Property.find).toHaveBeenCalledTimes(1);
      expect(Project.find).not.toHaveBeenCalled();
      expect(Builder.find).not.toHaveBeenCalled();
      expect(Vendor.find).not.toHaveBeenCalled();
      expect(Agent.find).not.toHaveBeenCalled();
    });

    it('should query projects with valid status enum values when type is "projects"', async () => {
      const mockProjects = [{ _id: 'proj1', name: 'Grand Horizon' }];
      const projectFindMock = {
        select: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              skip: jest.fn().mockReturnValue({
                limit: jest.fn().mockResolvedValue(mockProjects),
              }),
            }),
          }),
        }),
      };
      (Project.find as jest.Mock).mockReturnValue(projectFindMock);
      (Project.countDocuments as jest.Mock).mockResolvedValue(1);

      const { results, meta } = await SearchService.globalSearch('horizon', 'projects');

      expect(results).toEqual({ projects: mockProjects });
      expect(meta).toBeDefined();
      expect(Project.find).toHaveBeenCalledWith(
        expect.objectContaining({
          status: { $in: ['upcoming', 'under_construction', 'ready_to_move'] },
        })
      );
    });

    it('should safely escape regex special characters in queries', async () => {
      const propertyFindMock = {
        select: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              skip: jest.fn().mockReturnValue({
                limit: jest.fn().mockResolvedValue([]),
              }),
            }),
          }),
        }),
      };
      (Property.find as jest.Mock).mockReturnValue(propertyFindMock);
      (Property.countDocuments as jest.Mock).mockResolvedValue(0);

      await SearchService.globalSearch('test[.*+?^${}()|[', 'properties');

      expect(Property.find).toHaveBeenCalled();
    });
  });

  describe('autocomplete', () => {
    it('should return an empty array if query length is less than 2', async () => {
      const result1 = await SearchService.autocomplete('');
      const result2 = await SearchService.autocomplete('a');
      const result3 = await SearchService.autocomplete('  ');

      expect(result1).toEqual([]);
      expect(result2).toEqual([]);
      expect(result3).toEqual([]);
      expect(Property.distinct).not.toHaveBeenCalled();
    });

    it('should return typed suggestions across cities, localities, projects, builders, and vendors', async () => {
      (Property.distinct as jest.Mock)
        .mockResolvedValueOnce(['Hyderabad', 'Bangalore']) // cities
        .mockResolvedValueOnce(['Gachibowli', 'Hitec City']); // localities

      (Project.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([
            { name: 'Aparna Zenith', slug: 'aparna-zenith', address: { city: 'Hyderabad' } },
          ]),
        }),
      });

      (Builder.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([
            { name: 'Aparna Constructions', slug: 'aparna-constructions', city: 'Hyderabad' },
          ]),
        }),
      });

      (Vendor.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([
            { name: 'Apex Interiors', slug: 'apex-interiors', category: 'interior_design', city: 'Hyderabad' },
          ]),
        }),
      });

      (Agent.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([
              { _id: 'agent1', agencyName: 'Apex Realty Agents', city: 'Hyderabad' },
            ]),
          }),
        }),
      });

      const suggestions = await SearchService.autocomplete('ap');

      expect(suggestions).toEqual([
        { type: 'city', value: 'Hyderabad' },
        { type: 'city', value: 'Bangalore' },
        { type: 'locality', value: 'Gachibowli' },
        { type: 'locality', value: 'Hitec City' },
        { type: 'project', value: 'Aparna Zenith', slug: 'aparna-zenith', city: 'Hyderabad' },
        { type: 'builder', value: 'Aparna Constructions', slug: 'aparna-constructions', city: 'Hyderabad' },
        { type: 'vendor', value: 'Apex Interiors', slug: 'apex-interiors', category: 'interior_design', city: 'Hyderabad' },
        { type: 'agent', value: 'Apex Realty Agents', id: 'agent1', city: 'Hyderabad' },
      ]);
    });
  });


  describe('compareProperties', () => {
    it('should throw AppError 400 if propertyIds has less than 2 items', async () => {
      await expect(SearchService.compareProperties([validPropertyId1])).rejects.toThrow(AppError);
    });

    it('should throw AppError 400 if propertyIds has more than 4 items', async () => {
      await expect(
        SearchService.compareProperties([
          validPropertyId1,
          validPropertyId2,
          validPropertyId3,
          new Types.ObjectId().toString(),
          new Types.ObjectId().toString(),
        ])
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 400 if less than 2 properties are found in database', async () => {
      const mockPopulate3 = jest.fn().mockResolvedValue([{ _id: validPropertyId1, title: 'Only Property' }]);
      const mockPopulate2 = jest.fn().mockReturnValue({ populate: mockPopulate3 });
      const mockPopulate1 = jest.fn().mockReturnValue({ populate: mockPopulate2 });
      (Property.find as jest.Mock).mockReturnValue({ populate: mockPopulate1 });

      await expect(
        SearchService.compareProperties([validPropertyId1, validPropertyId2])
      ).rejects.toThrow(AppError);
    });

    it('should return populated properties when comparison requirements are met', async () => {
      const mockFound = [
        { _id: validPropertyId1, title: 'Property 1' },
        { _id: validPropertyId2, title: 'Property 2' },
      ];

      const mockPopulate3 = jest.fn().mockResolvedValue(mockFound);
      const mockPopulate2 = jest.fn().mockReturnValue({ populate: mockPopulate3 });
      const mockPopulate1 = jest.fn().mockReturnValue({ populate: mockPopulate2 });
      (Property.find as jest.Mock).mockReturnValue({ populate: mockPopulate1 });

      const result = await SearchService.compareProperties([validPropertyId1, validPropertyId2]);
      expect(result).toEqual(mockFound);
    });
  });


  describe('SavedSearch Operations', () => {
    it('should get saved searches for a specific user', async () => {
      const mockList = [{ _id: validSavedSearchId, title: 'Hyderabad 3BHK' }];
      (SavedSearch.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockList),
      });

      const result = await SearchService.getSavedSearches(validUserId);
      expect(SavedSearch.find).toHaveBeenCalledWith({ user: validUserId });
      expect(result).toEqual(mockList);
    });

    it('should create a saved search with user ID', async () => {
      const searchData = { title: 'Bangalore Villas', filters: { city: 'Bangalore' } };
      const createdRecord = { _id: validSavedSearchId, ...searchData, user: validUserId };
      (SavedSearch.create as jest.Mock).mockResolvedValue(createdRecord);

      const result = await SearchService.createSavedSearch(validUserId, searchData);
      expect(SavedSearch.create).toHaveBeenCalledWith({ ...searchData, user: validUserId });
      expect(result).toEqual(createdRecord);
    });

    it('should update a saved search owned by user', async () => {
      const updateData = { title: 'Updated Title' };
      const updatedRecord = { _id: validSavedSearchId, title: 'Updated Title', user: validUserId };
      (SavedSearch.findOneAndUpdate as jest.Mock).mockResolvedValue(updatedRecord);

      const result = await SearchService.updateSavedSearch(validUserId, validSavedSearchId, updateData);
      expect(SavedSearch.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: validSavedSearchId, user: validUserId },
        updateData,
        { new: true }
      );
      expect(result).toEqual(updatedRecord);
    });

    it('should throw AppError 404 if updating non-existent or unowned saved search', async () => {
      (SavedSearch.findOneAndUpdate as jest.Mock).mockResolvedValue(null);

      await expect(
        SearchService.updateSavedSearch(validUserId, validSavedSearchId, { title: 'Test' })
      ).rejects.toThrow(AppError);
    });

    it('should delete a saved search owned by user', async () => {
      (SavedSearch.findOneAndDelete as jest.Mock).mockResolvedValue({ _id: validSavedSearchId });

      const result = await SearchService.deleteSavedSearch(validUserId, validSavedSearchId);
      expect(SavedSearch.findOneAndDelete).toHaveBeenCalledWith({
        _id: validSavedSearchId,
        user: validUserId,
      });
      expect(result).toBe(true);
    });

    it('should throw AppError 404 if deleting non-existent or unowned saved search', async () => {
      (SavedSearch.findOneAndDelete as jest.Mock).mockResolvedValue(null);

      await expect(
        SearchService.deleteSavedSearch(validUserId, validSavedSearchId)
      ).rejects.toThrow(AppError);
    });
  });

  describe('getFrequentSearches', () => {
    it('should aggregate trending localities, projects, builders, and categories', async () => {
      const mockTrending = [{ locality: 'Gachibowli', city: 'Hyderabad', count: 12, avgPrice: 15000000 }];
      const mockProjects = [{ name: 'Prestige Heights', slug: 'prestige-heights' }];
      const mockBuilders = [{ name: 'Prestige Group', rating: 4.9 }];

      (Property.aggregate as jest.Mock).mockResolvedValue(mockTrending);
      (Project.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue(mockProjects),
          }),
        }),
      });
      (Builder.find as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue(mockBuilders),
          }),
        }),
      });

      const result = await SearchService.getFrequentSearches();

      expect(result.trendingLocalities).toEqual(mockTrending);
      expect(result.popularProjects).toEqual(mockProjects);
      expect(result.topBuilders).toEqual(mockBuilders);
      expect(result.popularCategories.length).toBeGreaterThan(0);
    });
  });
});
