import { VendorService } from '../../src/modules/vendor/vendor.service';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { KYCSubmission } from '../../src/modules/user/kyc.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/vendor/vendor.model');
jest.mock('../../src/modules/user/kyc.model');

describe('Unit: VendorService', () => {
  const validUserId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();
  const validVendorId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createVendor', () => {
    it('should throw 403 if vendor KYC is not approved', async () => {
      (KYCSubmission.findOne as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue(null),
      });

      await expect(
        VendorService.createVendor(validUserId, {
          name: 'Home Decor Studio',
          category: 'interior_design',
          phone: '9876543210',
          email: 'decor@example.com',
          city: 'Hyderabad',
          portfolio: [],
        })
      ).rejects.toThrow('KYC approval is required');
    });

    it('should create vendor when KYC is approved', async () => {
      (KYCSubmission.findOne as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue({ status: 'approved' }),
      });
      (Vendor.create as jest.Mock).mockResolvedValue({
        _id: validVendorId,
        name: 'Home Decor Studio',
        category: 'interior_design',
      });

      const result = await VendorService.createVendor(validUserId, {
        name: 'Home Decor Studio',
        category: 'interior_design',
        phone: '9876543210',
        email: 'decor@example.com',
        city: 'Hyderabad',
        portfolio: [],
      });

      expect(result.name).toBe('Home Decor Studio');
      expect(Vendor.create).toHaveBeenCalled();
    });
  });

  describe('deleteVendor', () => {
    it('should throw 404 if vendor not found', async () => {
      (Vendor.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        VendorService.deleteVendor(validVendorId, validUserId, 'vendor')
      ).rejects.toThrow(AppError);
    });

    it('should throw 403 if non-owner non-admin tries to delete vendor', async () => {
      (Vendor.findById as jest.Mock).mockResolvedValue({
        _id: validVendorId,
        owner: new Types.ObjectId(otherUserId),
      });

      await expect(
        VendorService.deleteVendor(validVendorId, validUserId, 'vendor')
      ).rejects.toThrow(AppError);
    });

    it('should delete vendor if owner', async () => {
      (Vendor.findById as jest.Mock).mockResolvedValue({
        _id: validVendorId,
        owner: new Types.ObjectId(validUserId),
      });
      (Vendor.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      const result = await VendorService.deleteVendor(validVendorId, validUserId, 'vendor');
      expect(result.message).toContain('deleted successfully');
      expect(Vendor.deleteOne).toHaveBeenCalledWith({ _id: validVendorId });
    });
  });

  describe('verifyVendor', () => {
    it('should toggle verification status', async () => {
      const mockVendor = {
        _id: validVendorId,
        isVerified: false,
        save: jest.fn().mockResolvedValue(true),
      };
      (Vendor.findById as jest.Mock).mockResolvedValue(mockVendor);

      const result = await VendorService.verifyVendor(validVendorId, true, 'adminId');
      expect(mockVendor.isVerified).toBe(true);
      expect(mockVendor.save).toHaveBeenCalled();
      expect(result.isVerified).toBe(true);
    });
  });
});
