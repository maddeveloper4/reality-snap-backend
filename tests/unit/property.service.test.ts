import { PropertyService } from '../../src/modules/property/property.service';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Auction } from '../../src/modules/auction/auction.model';
import { Advertisement } from '../../src/modules/ad/ad.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/auction/auction.model');
jest.mock('../../src/modules/ad/ad.model');

describe('Unit: PropertyService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPropertyById', () => {
    it('should throw AppError 404 if property not found', async () => {
      const pop3 = jest.fn().mockResolvedValue(null);
      const pop2 = jest.fn().mockReturnValue({ populate: pop3 });
      const pop1 = jest.fn().mockReturnValue({ populate: pop2 });
      (Property.findOne as jest.Mock).mockReturnValue({ populate: pop1 });

      await expect(PropertyService.getPropertyById('507f1f77bcf86cd799439011')).rejects.toThrow(AppError);
    });

    it('should return property if found', async () => {
      const fakeProp = { _id: '507f1f77bcf86cd799439011', title: 'Luxury Villa' };
      const pop3 = jest.fn().mockResolvedValue(fakeProp);
      const pop2 = jest.fn().mockReturnValue({ populate: pop3 });
      const pop1 = jest.fn().mockReturnValue({ populate: pop2 });
      (Property.findOne as jest.Mock).mockReturnValue({ populate: pop1 });
      (Property.updateOne as jest.Mock).mockReturnValue({ exec: jest.fn() });

      const result = await PropertyService.getPropertyById('507f1f77bcf86cd799439011');
      expect(result).toEqual({ ...fakeProp, isSaved: false });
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

  describe('getExploreBundle', () => {
    it('should return aggregated explore bundle components', async () => {
      const mockProps = [{ _id: 'prop1', title: 'Featured Villa' }];
      const mockProjects = [{ _id: 'proj1', name: 'Skyline Towers' }];
      const mockBuilders = [{ _id: 'b1', name: 'Prestige Group', rating: 4.8 }];
      const mockAuctions = [{ _id: 'a1', status: 'active' }];
      const mockHotLocations = [{ locality: 'Banjara Hills', city: 'Hyderabad', count: 12, avgPrice: 15000000 }];
      const mockBanners = [{ _id: 'ad1', title: 'Summer Offer' }];

      // Mock Property.find chain
      const propChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProps),
      };
      (Property.find as jest.Mock).mockReturnValue(propChain);

      // Mock Project.find chain
      const projectChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProjects),
      };
      (Project.find as jest.Mock).mockReturnValue(projectChain);

      // Mock Builder.find chain
      const builderChain = {
        sort: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockBuilders),
      };
      (Builder.find as jest.Mock).mockReturnValue(builderChain);

      // Mock Auction.find chain
      const auctionChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockAuctions),
      };
      (Auction.find as jest.Mock).mockReturnValue(auctionChain);

      // Mock Property.aggregate
      (Property.aggregate as jest.Mock).mockResolvedValue(mockHotLocations);

      // Mock Advertisement.find chain
      const adChain = {
        select: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockBanners),
      };
      (Advertisement.find as jest.Mock).mockReturnValue(adChain);

      // Mock countDocuments
      (Property.countDocuments as jest.Mock).mockResolvedValue(45);
      (Project.countDocuments as jest.Mock).mockResolvedValue(10);
      (Builder.countDocuments as jest.Mock).mockResolvedValue(8);
      (Auction.countDocuments as jest.Mock).mockResolvedValue(3);

      const bundle = await PropertyService.getExploreBundle('Hyderabad');

      expect(bundle).toHaveProperty('featuredProperties', mockProps);
      expect(bundle).toHaveProperty('featuredProjects', mockProjects);
      expect(bundle).toHaveProperty('topBuilders', mockBuilders);
      expect(bundle).toHaveProperty('liveAuctions', mockAuctions);
      expect(bundle).toHaveProperty('hotLocations', mockHotLocations);
      expect(bundle).toHaveProperty('heroBanners', mockBanners);
      expect(bundle).toHaveProperty('stats', {
        totalProperties: 45,
        totalProjects: 10,
        verifiedBuilders: 8,
        activeAuctions: 3,
      });
    });
  });

  describe('getProperties with status filters', () => {
    it('should default to status available when status is not specified', async () => {
      const mockProps = [{ _id: 'prop1', title: 'Available Apartment', status: 'available' }];
      const propChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProps),
      };
      (Property.find as jest.Mock).mockReturnValue(propChain);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await PropertyService.getProperties({ page: 1, limit: 10, sort: 'newest', radiusKm: 10 });
      expect(Property.find).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'available' })
      );
      expect(result.properties).toHaveLength(1);
    });

    it('should query sold properties when status=sold is provided', async () => {
      const mockProps = [{ _id: 'prop2', title: 'Sold Apartment', status: 'sold' }];
      const propChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProps),
      };
      (Property.find as jest.Mock).mockReturnValue(propChain);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await PropertyService.getProperties({ status: 'sold', page: 1, limit: 10, sort: 'newest', radiusKm: 10 });
      expect(Property.find).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'sold' })
      );
      expect(result.properties).toEqual([{ ...mockProps[0], isSaved: false }]);
    });

    it('should query all properties regardless of status when status=all is specified', async () => {
      const mockProps = [{ _id: 'prop3', title: 'Any Status Apartment' }];
      const propChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProps),
      };
      (Property.find as jest.Mock).mockReturnValue(propChain);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await PropertyService.getProperties({ status: 'all', page: 1, limit: 10, sort: 'newest', radiusKm: 10 });
      expect(Property.find).toHaveBeenCalledWith({});
      expect(result.properties).toEqual([{ ...mockProps[0], isSaved: false }]);
    });

    it('should query properties with furnishing, possessionStatus, and isVerified filters', async () => {
      const mockProps = [{ _id: 'prop4', title: 'Furnished Verified Apartment' }];
      const propChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProps),
      };
      (Property.find as jest.Mock).mockReturnValue(propChain);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await PropertyService.getProperties({
        furnishing: 'fully-furnished',
        possessionStatus: 'ready_to_move',
        isVerified: true,
        page: 1,
        limit: 10,
        sort: 'newest',
        radiusKm: 10,
      });

      expect(Property.find).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'available',
          'features.furnishing': 'fully-furnished',
          isVerified: true,
        })
      );
      expect(result.properties).toEqual([{ ...mockProps[0], isSaved: false }]);
    });
  });

  describe('updateListingStatus with auction lifecycle', () => {
    it('should block status change to rented or available when an active auction exists', async () => {
      const userId = '507f1f77bcf86cd799439011';
      const fakeProp = {
        _id: '507f1f77bcf86cd799439012',
        owner: userId,
        status: 'in-auction',
        save: jest.fn().mockResolvedValue(true),
      };
      (Property.findById as jest.Mock).mockResolvedValue(fakeProp);
      (Auction.findOne as jest.Mock).mockResolvedValue({ _id: 'a1', status: 'active' });

      await expect(
        PropertyService.updateListingStatus(fakeProp._id, userId, 'user', { status: 'available' })
      ).rejects.toThrow(/active live auction in progress/);
    });

    it('should allow owner to update status to sold or rented', async () => {
      const userId = '507f1f77bcf86cd799439011';
      const fakeProp = {
        _id: '507f1f77bcf86cd799439012',
        owner: userId,
        status: 'available',
        save: jest.fn().mockResolvedValue(true),
      };
      (Property.findById as jest.Mock).mockResolvedValue(fakeProp);

      const updated = await PropertyService.updateListingStatus(fakeProp._id, userId, 'user', { status: 'sold' });
      expect(fakeProp.status).toBe('sold');
      expect(fakeProp.save).toHaveBeenCalled();
      expect(updated.status).toBe('sold');
    });
  });
});
