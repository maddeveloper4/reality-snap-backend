import { AdminService } from '../../src/modules/admin/admin.service';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { User } from '../../src/modules/user/user.model';
import { AuditLog } from '../../src/modules/admin/audit-log.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/vendor/vendor.model');
jest.mock('../../src/modules/lead/lead.model');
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

  describe('listEntities', () => {
    it('should list properties with pagination and population', async () => {
      const mockQueryBuilder = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([{ _id: validPropId, title: 'Sample Property' }]),
      };

      (Property.find as jest.Mock).mockReturnValue(mockQueryBuilder);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await AdminService.listEntities('properties', { page: 1, limit: 25 });
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.pagination.limit).toBe(25);
    });

    it('should list projects and builders properly', async () => {
      const mockQueryBuilder = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([{ _id: 'proj1', name: 'Grand Towers' }]),
      };

      (Project.find as jest.Mock).mockReturnValue(mockQueryBuilder);
      (Project.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await AdminService.listEntities('projects', { page: 1, limit: 25 });
      expect(result.data[0].name).toBe('Grand Towers');
    });

    it('should throw AppError 400 for unsupported entity type', async () => {
      await expect(AdminService.listEntities('unknown_entity', { page: 1, limit: 25 })).rejects.toThrow(AppError);
    });
  });

  describe('getEntity, updateEntity, deleteEntity', () => {
    it('should get an entity by id', async () => {
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue({ _id: 'b1', name: 'Prestige Builders' }),
      };
      (Builder.findById as jest.Mock).mockReturnValue(mockQueryBuilder);

      const result = await AdminService.getEntity('builders', 'b1');
      expect(result.name).toBe('Prestige Builders');
    });

    it('should update entity and record audit log', async () => {
      const fakeBuilder = {
        _id: 'b1',
        name: 'Old Name',
        save: jest.fn().mockResolvedValue(true),
      };
      (Builder.findById as jest.Mock).mockResolvedValue(fakeBuilder);
      (AuditLog.create as jest.Mock).mockResolvedValue({});

      const result = await AdminService.updateEntity('builders', 'b1', { name: 'New Name' }, validAdminId);
      expect(result.name).toBe('New Name');
      expect(fakeBuilder.save).toHaveBeenCalled();
      expect(AuditLog.create).toHaveBeenCalled();
    });

    it('should delete entity and record audit log', async () => {
      const fakeBuilder = { _id: 'b1', name: 'Builder to delete' };
      (Builder.findById as jest.Mock).mockResolvedValue(fakeBuilder);
      (Builder.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });
      (AuditLog.create as jest.Mock).mockResolvedValue({});

      const result = await AdminService.deleteEntity('builders', 'b1', validAdminId);
      expect(result.message).toContain('deleted successfully');
      expect(Builder.deleteOne).toHaveBeenCalledWith({ _id: 'b1' });
      expect(AuditLog.create).toHaveBeenCalled();
    });
  });

  describe('getAuditLogs', () => {
    it('should query audit logs with pagination and normalize response fields', async () => {
      const mockLogs = [
        {
          _id: 'log1',
          user: { _id: 'u1', name: 'Admin One', email: 'admin@test.com' },
          action: 'UPDATE_ENTITY_USERS',
          details: { entityId: 'e1', entityType: 'users' },
          createdAt: new Date(),
        },
      ];

      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockLogs),
      };

      (AuditLog.find as jest.Mock).mockReturnValue(mockQuery);
      (AuditLog.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await AdminService.getAuditLogs({ page: 1, limit: 10 });

      expect(AuditLog.find).toHaveBeenCalledWith({});
      expect(mockQuery.skip).toHaveBeenCalledWith(0);
      expect(mockQuery.limit).toHaveBeenCalledWith(10);
      expect(result.logs).toHaveLength(1);
      expect(result.logs[0].targetModel).toBe('Users');
      expect(result.logs[0].targetId).toBe('e1');
      expect(result.logs[0].admin).toBeDefined();
      expect(result.meta.total).toBe(1);
    });

    it('should build action category regex when action is "update"', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      };

      (AuditLog.find as jest.Mock).mockReturnValue(mockQuery);
      (AuditLog.countDocuments as jest.Mock).mockResolvedValue(0);

      await AdminService.getAuditLogs({ action: 'update', target: '' });

      expect(AuditLog.find).toHaveBeenCalledWith(
        expect.objectContaining({
          $and: expect.arrayContaining([
            expect.objectContaining({
              action: expect.any(Object),
            }),
          ]),
        })
      );
    });

    it('should filter by target when provided and ignore empty target', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      };

      (AuditLog.find as jest.Mock).mockReturnValue(mockQuery);
      (AuditLog.countDocuments as jest.Mock).mockResolvedValue(0);

      await AdminService.getAuditLogs({ target: 'users' });

      expect(AuditLog.find).toHaveBeenCalledWith(
        expect.objectContaining({
          $and: expect.arrayContaining([
            expect.objectContaining({
              $or: expect.any(Array),
            }),
          ]),
        })
      );
    });

    it('should support legacy numeric arguments for backward compatibility', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      };

      (AuditLog.find as jest.Mock).mockReturnValue(mockQuery);
      (AuditLog.countDocuments as jest.Mock).mockResolvedValue(0);

      const result = await AdminService.getAuditLogs(2, 15);
      expect(mockQuery.skip).toHaveBeenCalledWith(15);
      expect(mockQuery.limit).toHaveBeenCalledWith(15);
      expect(result.meta.page).toBe(2);
    });
  });
});

