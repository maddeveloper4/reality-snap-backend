import { PropertyService } from '../../src/modules/property/property.service';
import { Property } from '../../src/modules/property/property.model';
import { Types } from 'mongoose';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/auction/auction.model');
jest.mock('../../src/modules/ad/ad.model');
jest.mock('../../src/modules/lead/lead.model');

describe('Unit: Property Draft Workflow & Isolation', () => {
  const mockUserId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('saveDraft', () => {
    it('should create a new draft when no draftId is provided', async () => {
      const draftPayload = {
        propertyType: 'apartment' as const,
        listingType: 'sale' as const,
        title: 'Work in Progress Apartment',
      };

      const mockSavedDraft = {
        _id: new Types.ObjectId(),
        ...draftPayload,
        status: 'draft',
        owner: new Types.ObjectId(mockUserId),
        save: jest.fn().mockResolvedValue(true),
      };

      (Property as unknown as jest.Mock).mockImplementation(() => mockSavedDraft);

      const result = await PropertyService.saveDraft(mockUserId, draftPayload);

      expect(Property).toHaveBeenCalledWith(
        expect.objectContaining({
          propertyType: 'apartment',
          listingType: 'sale',
          status: 'draft',
        })
      );
      expect(result.status).toBe('draft');
      expect(mockSavedDraft.save).toHaveBeenCalled();
    });

    it('should update an existing draft when draftId is provided by the same owner', async () => {
      const draftId = new Types.ObjectId().toString();
      const existingDraft = {
        _id: new Types.ObjectId(draftId),
        title: 'Initial Step 1 Draft',
        status: 'draft',
        owner: { toString: () => mockUserId },
        address: { city: 'Hyderabad' },
        features: { areaSqFt: 1200 },
        save: jest.fn().mockResolvedValue(true),
      };

      (Property.findById as jest.Mock).mockResolvedValue(existingDraft);

      const step2Payload = {
        draftId,
        title: 'Updated Step 2 Draft',
        description: 'Now adding full details and description',
        address: { locality: 'Madhapur' },
      };

      const result = await PropertyService.saveDraft(mockUserId, step2Payload);

      expect(Property.findById).toHaveBeenCalledWith(draftId);
      expect(result.title).toBe('Updated Step 2 Draft');
      expect(existingDraft.address).toEqual({ city: 'Hyderabad', locality: 'Madhapur' });
      expect(existingDraft.save).toHaveBeenCalled();
    });

    it('should throw 403 when trying to update another user draft', async () => {
      const draftId = new Types.ObjectId().toString();
      const existingDraft = {
        _id: new Types.ObjectId(draftId),
        status: 'draft',
        owner: { toString: () => otherUserId },
      };

      (Property.findById as jest.Mock).mockResolvedValue(existingDraft);

      await expect(
        PropertyService.saveDraft(mockUserId, { draftId, title: 'Malicious Update' })
      ).rejects.toThrow('Unauthorized');
    });

    it('should throw 404 if draftId does not exist', async () => {
      const draftId = new Types.ObjectId().toString();
      (Property.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        PropertyService.saveDraft(mockUserId, { draftId, title: 'Nonexistent' })
      ).rejects.toThrow(AppError);
    });
  });

  describe('publishDraft', () => {
    it('should reject publishing if listing is not in draft status', async () => {
      const propId = new Types.ObjectId().toString();
      const property = {
        _id: new Types.ObjectId(propId),
        status: 'available',
        owner: { toString: () => mockUserId },
      };

      (Property.findById as jest.Mock).mockResolvedValue(property);

      await expect(
        PropertyService.publishDraft(propId, mockUserId, 'owner')
      ).rejects.toThrow('Cannot publish property');
    });

    it('should reject publishing if required fields are missing', async () => {
      const propId = new Types.ObjectId().toString();
      const incompleteDraft = {
        _id: new Types.ObjectId(propId),
        status: 'draft',
        owner: { toString: () => mockUserId },
        title: 'Incomplete Draft',
      };

      (Property.findById as jest.Mock).mockResolvedValue(incompleteDraft);

      await expect(
        PropertyService.publishDraft(propId, mockUserId, 'owner')
      ).rejects.toThrow('Cannot publish draft due to missing required fields');
    });

    it('should successfully publish a complete draft to available status', async () => {
      const propId = new Types.ObjectId().toString();
      const completeDraft: any = {
        _id: new Types.ObjectId(propId),
        status: 'draft',
        owner: { toString: () => mockUserId },
        title: 'Complete Luxury Penthouse with Lake View',
        description: 'Stunning luxury penthouse with high ceilings, italian marble, and private deck.',
        price: 25000000,
        listingType: 'sale',
        propertyType: 'penthouse',
        address: {
          locality: 'Banjara Hills',
          city: 'Hyderabad',
          state: 'Telangana',
          country: 'India',
        },
        features: {
          areaSqFt: 3500,
          bedrooms: 4,
          bathrooms: 4,
        },
        amenities: ['Gym', 'Swimming Pool', 'Clubhouse'],
        media: [{ url: 'https://example.com/penthouse.jpg', order: 0 }],
        save: jest.fn().mockResolvedValue(true),
      };

      (Property.findById as jest.Mock).mockResolvedValue(completeDraft);

      const result = await PropertyService.publishDraft(propId, mockUserId, 'owner');

      expect(result.status).toBe('available');
      expect(result.expiresAt).toBeDefined();
      expect(completeDraft.save).toHaveBeenCalled();
    });
  });

  describe('User-Scoped Isolation', () => {
    it('should throw 404 when non-owner requests a draft by ID', async () => {
      const draftId = new Types.ObjectId().toString();
      const draftProperty = {
        _id: new Types.ObjectId(draftId),
        status: 'draft',
        owner: { toString: () => mockUserId },
      };

      const pop3 = jest.fn().mockResolvedValue(draftProperty);
      const pop2 = jest.fn().mockReturnValue({ populate: pop3 });
      const pop1 = jest.fn().mockReturnValue({ populate: pop2 });
      (Property.findOne as jest.Mock).mockReturnValue({ populate: pop1 });

      await expect(
        PropertyService.getPropertyById(draftId, otherUserId)
      ).rejects.toThrow('Property listing not found');
    });

    it('should allow owner to access their own draft by ID', async () => {
      const draftId = new Types.ObjectId().toString();
      const draftProperty = {
        _id: new Types.ObjectId(draftId),
        title: 'Draft in Progress',
        status: 'draft',
        owner: { toString: () => mockUserId },
      };

      const pop3 = jest.fn().mockResolvedValue(draftProperty);
      const pop2 = jest.fn().mockReturnValue({ populate: pop3 });
      const pop1 = jest.fn().mockReturnValue({ populate: pop2 });
      (Property.findOne as jest.Mock).mockReturnValue({ populate: pop1 });
      (Property.updateOne as jest.Mock).mockReturnValue({ exec: jest.fn() });

      const result = await PropertyService.getPropertyById(draftId, mockUserId);
      expect(result).toBeDefined();
      expect(result.status).toBe('draft');
    });

    it('should exclude drafts from public searches when status=all', async () => {
      const limitMock = jest.fn().mockResolvedValue([]);
      const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
      const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
      const populateMock = jest.fn().mockReturnValue({ sort: sortMock });
      (Property.find as jest.Mock).mockReturnValue({ populate: populateMock });
      (Property.countDocuments as jest.Mock).mockResolvedValue(0);

      await PropertyService.getProperties({ status: 'all', page: 1, limit: 10 } as any);

      expect(Property.find).toHaveBeenCalledWith(
        expect.objectContaining({
          status: { $ne: 'draft' },
        })
      );
    });
  });
});
