import { PropertyService } from '../../src/modules/property/property.service';
import { Property } from '../../src/modules/property/property.model';
import { Types } from 'mongoose';
import { User } from '../../src/modules/user/user.model';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Auction } from '../../src/modules/auction/auction.model';
import { Advertisement } from '../../src/modules/ad/ad.model';
import { Lead } from '../../src/modules/lead/lead.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/auction/auction.model');
jest.mock('../../src/modules/ad/ad.model');
jest.mock('../../src/modules/lead/lead.model');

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

  describe('getSavedProperties', () => {
    const userId = '507f1f77bcf86cd799439011';
    const propId1 = '507f1f77bcf86cd799439012';
    const propId2 = '507f1f77bcf86cd799439013';

    it('should return empty list and zero stats if user has no saved properties', async () => {
      (User.findById as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ savedProperties: [] }),
        }),
      });

      const result = await PropertyService.getSavedProperties(userId, { page: 1, limit: 10, category: 'all', sortBy: 'newest' });
      expect(result.properties).toEqual([]);
      expect(result.stats).toEqual({ total: 0, buy: 0, rent: 0, newProjects: 0, commercial: 0 });
      expect(result.meta.total).toBe(0);
    });

    it('should filter saved properties by category buy and expose top-level bedrooms, bathrooms, and propertyType', async () => {
      (User.findById as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ savedProperties: [propId1, propId2] }),
        }),
      });

      const allSavedDocs = [
        { _id: propId1, listingType: 'sale', propertyType: 'villa', project: 'proj1' },
        { _id: propId2, listingType: 'rent', propertyType: 'apartment' },
      ];

      // Mock Property.find for stats calculation
      (Property.find as jest.Mock).mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(allSavedDocs),
        }),
      });

      // Mock Property.find for filtered paginated query
      const matchingDoc = {
        _id: propId1,
        title: 'Luxurious Serenity Villa',
        price: 37500000,
        listingType: 'sale',
        propertyType: 'villa',
        features: {
          bedrooms: 4,
          bathrooms: 3,
          areaSqFt: 3500,
        },
        address: { locality: 'Mega Hills', city: 'Hyderabad' },
        media: [{ url: 'https://example.com/img.jpg' }],
        toObject: () => ({
          _id: propId1,
          title: 'Luxurious Serenity Villa',
          price: 37500000,
          listingType: 'sale',
          propertyType: 'villa',
          features: {
            bedrooms: 4,
            bathrooms: 3,
            areaSqFt: 3500,
          },
          address: { locality: 'Mega Hills', city: 'Hyderabad' },
          media: [{ url: 'https://example.com/img.jpg' }],
        }),
      };

      const queryChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([matchingDoc]),
      };
      (Property.find as jest.Mock).mockReturnValueOnce(queryChain);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await PropertyService.getSavedProperties(userId, {
        page: 1,
        limit: 12,
        category: 'buy',
        sortBy: 'newest',
      });

      // Verify category filter includes sale/buy and does not exclude properties with project
      expect(Property.find).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          _id: expect.anything(),
          listingType: { $in: ['sale', 'buy'] },
          propertyType: expect.objectContaining({ $nin: expect.any(Array) }),
        })
      );

      // Verify stats
      expect(result.stats).toEqual({
        total: 2,
        buy: 1,
        rent: 1,
        newProjects: 1,
        commercial: 0,
      });

      // Verify top-level fields
      expect(result.properties.length).toBe(1);
      const prop = result.properties[0];
      expect(prop._id).toBe(propId1);
      expect(prop.isSaved).toBe(true);
      expect(prop.bedrooms).toBe(4);
      expect(prop.bathrooms).toBe(3);
      expect(prop.propertyType).toBe('villa');
    });
  });

  describe('renewProperty', () => {
    it('should renew property for 45 days and reset status to available', async () => {
      const ownerId = new Types.ObjectId().toString();
      const propDoc: any = {
        _id: 'prop-123',
        title: 'Penthouse Apartment',
        owner: ownerId,
        status: 'expired',
        expiresAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
        save: jest.fn().mockResolvedValue(true),
      };
      (Property.findById as jest.Mock).mockResolvedValue(propDoc);

      const result = await PropertyService.renewProperty('prop-123', ownerId, 'user');

      expect(result.status).toBe('available');
      expect(result.expiresAt!.getTime()).toBeGreaterThan(Date.now() + 44 * 24 * 60 * 60 * 1000);
      expect(propDoc.save).toHaveBeenCalled();
    });

    it('should throw 403 when non-owner non-admin tries to renew listing', async () => {
      const ownerId = new Types.ObjectId().toString();
      const otherUserId = new Types.ObjectId().toString();
      const propDoc: any = {
        _id: 'prop-123',
        owner: ownerId,
        status: 'expired',
      };
      (Property.findById as jest.Mock).mockResolvedValue(propDoc);

      await expect(
        PropertyService.renewProperty('prop-123', otherUserId, 'user')
      ).rejects.toThrow('Unauthorized');
    });
  });

  describe('getMyListings', () => {
    it('should return properties with leads and leadsCount alongside views', async () => {
      const ownerId = new Types.ObjectId().toString();
      const propId1 = new Types.ObjectId();
      const propId2 = new Types.ObjectId();

      const mockProperties = [
        {
          _id: propId1,
          title: 'Villa Alpha',
          views: 900,
          owner: ownerId,
          toObject: () => ({ _id: propId1, title: 'Villa Alpha', views: 900, owner: ownerId }),
        },
        {
          _id: propId2,
          title: 'Apartment Beta',
          views: 450,
          owner: ownerId,
          toObject: () => ({ _id: propId2, title: 'Apartment Beta', views: 450, owner: ownerId }),
        },
      ];

      const limitMock = jest.fn().mockResolvedValue(mockProperties);
      const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
      const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
      (Property.find as jest.Mock).mockReturnValue({ sort: sortMock });
      (Property.countDocuments as jest.Mock).mockResolvedValue(2);

      // Mock Lead aggregation returning 7 leads for propId1, and 0 for propId2
      (Lead.aggregate as jest.Mock).mockResolvedValue([
        { _id: propId1, count: 7 },
      ]);

      const result = await PropertyService.getMyListings(ownerId, { page: 1, limit: 10 });

      expect(result.properties).toHaveLength(2);
      expect(result.properties[0]).toMatchObject({
        title: 'Villa Alpha',
        views: 900,
        leads: 7,
        leadsCount: 7,
      });
      expect(result.properties[1]).toMatchObject({
        title: 'Apartment Beta',
        views: 450,
        leads: 0,
        leadsCount: 0,
      });
      expect(result.meta).toMatchObject({
        page: 1,
        limit: 10,
        total: 2,
      });
      expect(Lead.aggregate).toHaveBeenCalledWith([
        { $match: { property: { $in: [propId1, propId2] } } },
        { $group: { _id: '$property', count: { $sum: 1 } } },
      ]);
    });
  });
});
