import { VendorService } from '../../src/modules/vendor/vendor.service';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { KYCSubmission } from '../../src/modules/user/kyc.model';
import { Types } from 'mongoose';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/vendor/vendor.model');
jest.mock('../../src/modules/user/kyc.model');
jest.mock('../../src/modules/user/user.model');

describe('Unit: Vendor Draft Workflow & Isolation', () => {
  const mockUserId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('saveDraft', () => {
    it('should create a new draft when no draftId is provided', async () => {
      const draftPayload = {
        name: 'My Incomplete Interior Studio',
        category: 'interior_design' as const,
      };

      const mockSavedDraft = {
        _id: new Types.ObjectId(),
        ...draftPayload,
        status: 'draft',
        owner: new Types.ObjectId(mockUserId),
        save: jest.fn().mockResolvedValue(true),
      };

      (Vendor as unknown as jest.Mock).mockImplementation(() => mockSavedDraft);

      const result = await VendorService.saveDraft(mockUserId, draftPayload);

      expect(Vendor).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'My Incomplete Interior Studio',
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
        name: 'Step 1 Studio',
        status: 'draft',
        owner: { toString: () => mockUserId },
        save: jest.fn().mockResolvedValue(true),
      };

      (Vendor.findById as jest.Mock).mockResolvedValue(existingDraft);

      const step2Payload = {
        draftId,
        description: 'Updated with experience and description',
        city: 'Hyderabad',
      };

      const result = await VendorService.saveDraft(mockUserId, step2Payload);

      expect(Vendor.findById).toHaveBeenCalledWith(draftId);
      expect(result.city).toBe('Hyderabad');
      expect(existingDraft.save).toHaveBeenCalled();
    });

    it('should throw 403 when trying to update another vendor draft', async () => {
      const draftId = new Types.ObjectId().toString();
      const existingDraft = {
        _id: new Types.ObjectId(draftId),
        status: 'draft',
        owner: { toString: () => otherUserId },
      };

      (Vendor.findById as jest.Mock).mockResolvedValue(existingDraft);

      await expect(
        VendorService.saveDraft(mockUserId, { draftId, name: 'Malicious Update' })
      ).rejects.toThrow('Unauthorized');
    });
  });

  describe('publishDraft', () => {
    it('should reject publishing if vendor KYC is not approved', async () => {
      const vendorId = new Types.ObjectId().toString();
      const sortMock = jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue({ status: 'pending' }) });
      (KYCSubmission.findOne as jest.Mock).mockReturnValue({ sort: sortMock });

      await expect(
        VendorService.publishDraft(vendorId, mockUserId)
      ).rejects.toThrow('Vendor KYC approval is required before publishing');
    });

    it('should reject publishing if required fields are missing', async () => {
      const vendorId = new Types.ObjectId().toString();
      const sortMock = jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue({ status: 'approved' }) });
      (KYCSubmission.findOne as jest.Mock).mockReturnValue({ sort: sortMock });

      const incompleteVendor = {
        _id: new Types.ObjectId(vendorId),
        status: 'draft',
        owner: { toString: () => mockUserId },
        name: 'Incomplete Studio',
        // missing phone, email, city, category, etc.
      };

      (Vendor.findById as jest.Mock).mockResolvedValue(incompleteVendor);

      await expect(
        VendorService.publishDraft(vendorId, mockUserId)
      ).rejects.toThrow('Cannot publish draft due to missing required fields');
    });

    it('should successfully publish complete draft to active status', async () => {
      const vendorId = new Types.ObjectId().toString();
      const sortMock = jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue({ status: 'approved' }) });
      (KYCSubmission.findOne as jest.Mock).mockReturnValue({ sort: sortMock });

      const completeVendor: any = {
        _id: new Types.ObjectId(vendorId),
        status: 'draft',
        owner: { toString: () => mockUserId },
        name: 'Modern Living Interiors',
        category: 'interior_design',
        phone: '+919876543210',
        email: 'info@modernliving.com',
        city: 'Hyderabad',
        description: 'Complete interior design services for luxury apartments and villas.',
        save: jest.fn().mockResolvedValue(true),
      };

      (Vendor.findById as jest.Mock).mockResolvedValue(completeVendor);

      const result = await VendorService.publishDraft(vendorId, mockUserId);

      expect(result.status).toBe('active');
      expect(completeVendor.save).toHaveBeenCalled();
    });
  });

  describe('User-Scoped Isolation', () => {
    it('should throw 404 when non-owner requests a draft vendor profile by ID', async () => {
      const vendorId = new Types.ObjectId().toString();
      const draftVendor = {
        _id: new Types.ObjectId(vendorId),
        status: 'draft',
        owner: { toString: () => mockUserId },
      };

      (Vendor.findOne as jest.Mock).mockResolvedValue(draftVendor);

      await expect(
        VendorService.getVendorById(vendorId, otherUserId)
      ).rejects.toThrow('Vendor profile not found');
    });

    it('should allow owner to access their draft vendor profile by ID', async () => {
      const vendorId = new Types.ObjectId().toString();
      const draftVendor = {
        _id: new Types.ObjectId(vendorId),
        status: 'draft',
        owner: { toString: () => mockUserId },
      };

      (Vendor.findOne as jest.Mock).mockResolvedValue(draftVendor);

      const result = await VendorService.getVendorById(vendorId, mockUserId);
      expect(result).toBeDefined();
      expect(result.status).toBe('draft');
    });

    it('should exclude drafts from public vendor directory by default', async () => {
      const limitMock = jest.fn().mockResolvedValue([]);
      const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
      const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
      (Vendor.find as jest.Mock).mockReturnValue({ sort: sortMock });
      (Vendor.countDocuments as jest.Mock).mockResolvedValue(0);

      await VendorService.getVendors({ page: 1, limit: 10 } as any);

      expect(Vendor.find).toHaveBeenCalledWith(
        expect.objectContaining({
          status: { $ne: 'draft' },
        })
      );
    });
  });
});
