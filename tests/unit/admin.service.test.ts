import { AdminService } from '../../src/modules/admin/admin.service';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';
import { AuditLog } from '../../src/modules/admin/audit-log.model';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/admin/audit-log.model');

describe('Unit: AdminService', () => {
  const validAdminId = '507f1f77bcf86cd799439011';
  const validPropId = '507f1f77bcf86cd799439022';
  const validPropId2 = '507f1f77bcf86cd799439033';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('verifyProperty', () => {
    it('should set isVerified and create audit log', async () => {
      const fakeProperty = {
        _id: validPropId,
        isVerified: false,
        save: jest.fn().mockResolvedValue(true),
      };
      (Property.findById as jest.Mock).mockResolvedValue(fakeProperty);
      (AuditLog.create as jest.Mock).mockResolvedValue({});

      const result = await AdminService.verifyProperty(validPropId, true, validAdminId);

      expect(fakeProperty.isVerified).toBe(true);
      expect(fakeProperty.save).toHaveBeenCalled();
      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'VERIFY_PROPERTY',
        })
      );
      expect(result).toEqual(fakeProperty);
    });
  });

  describe('bulkApproveProperties', () => {
    it('should approve multiple properties and log action', async () => {
      (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 2 });
      (AuditLog.create as jest.Mock).mockResolvedValue({});

      const result = await AdminService.bulkApproveProperties([validPropId, validPropId2], validAdminId);

      expect(Property.updateMany).toHaveBeenCalledWith(
        { _id: { $in: [validPropId, validPropId2] } },
        { $set: { isVerified: true } }
      );
      expect(result.message).toContain('2 properties approved');
    });
  });
});
