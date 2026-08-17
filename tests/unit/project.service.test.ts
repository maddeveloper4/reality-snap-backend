import { ProjectService } from '../../src/modules/project/project.service';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Property } from '../../src/modules/property/property.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/property/property.model');

describe('Unit: ProjectService', () => {
  const validUserId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();
  const validBuilderId = new Types.ObjectId().toString();
  const targetBuilderId = new Types.ObjectId().toString();
  const validProjectId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createProject', () => {
    it('should throw AppError 404 if builder profile is not found', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ProjectService.createProject(validUserId, 'builder', {
          name: 'Grand Horizon',
          builder: validBuilderId,
          description: 'A luxurious residential community',
          projectType: 'residential',
          status: 'under_construction',
          address: { locality: 'Whitefield', city: 'Bangalore', state: 'Karnataka' },
          amenities: ['Pool', 'Gym'],
          unitConfigurations: [],
          media: [],
          isFeatured: false,
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 403 if caller does not own the builder profile and is not admin', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(otherUserId),
      });

      await expect(
        ProjectService.createProject(validUserId, 'builder', {
          name: 'Grand Horizon',
          builder: validBuilderId,
          description: 'A luxurious residential community',
          projectType: 'residential',
          status: 'under_construction',
          address: { locality: 'Whitefield', city: 'Bangalore', state: 'Karnataka' },
          amenities: ['Pool', 'Gym'],
          unitConfigurations: [],
          media: [],
          isFeatured: false,
        })
      ).rejects.toThrow(AppError);
    });

    it('should successfully create project and increment ongoingProjects for under_construction project', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const fakeCreated = {
        _id: validProjectId,
        name: 'Grand Horizon',
        slug: 'grand-horizon-abcd',
        builder: validBuilderId,
        status: 'under_construction',
      };
      (Project.create as jest.Mock).mockResolvedValue(fakeCreated);

      const result = await ProjectService.createProject(validUserId, 'builder', {
        name: 'Grand Horizon',
        builder: validBuilderId,
        description: 'A luxurious residential community with world-class amenities',
        projectType: 'residential',
        status: 'under_construction',
        address: { locality: 'Whitefield', city: 'Bangalore', state: 'Karnataka' },
        amenities: ['Pool', 'Gym'],
        unitConfigurations: [],
        media: [],
        isFeatured: false,
      });

      expect(Builder.findById).toHaveBeenCalledWith(validBuilderId);
      expect(Project.create).toHaveBeenCalled();
      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: validBuilderId },
        { $inc: { totalProjects: 1, ongoingProjects: 1 } }
      );
      expect(result).toEqual(fakeCreated);
    });

    it('should increment completedProjects when status is ready_to_move', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });
      (Project.create as jest.Mock).mockResolvedValue({ _id: validProjectId, status: 'ready_to_move' });

      await ProjectService.createProject(validUserId, 'builder', {
        name: 'Completed Heights',
        builder: validBuilderId,
        description: 'Ready to move in luxury apartments',
        projectType: 'residential',
        status: 'ready_to_move',
        address: { locality: 'Indiranagar', city: 'Bangalore', state: 'Karnataka' },
        amenities: [],
        unitConfigurations: [],
        media: [],
        isFeatured: false,
      });

      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: validBuilderId },
        { $inc: { totalProjects: 1, completedProjects: 1 } }
      );
    });

    it('should allow admin to create project under any builder profile', async () => {
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(otherUserId),
      });
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });
      (Project.create as jest.Mock).mockResolvedValue({ _id: validProjectId });

      const result = await ProjectService.createProject('admin-user-id', 'admin', {
        name: 'Admin Created Project',
        builder: validBuilderId,
        description: 'Admin created project for verification',
        projectType: 'commercial',
        status: 'upcoming',
        address: { locality: 'BKC', city: 'Mumbai', state: 'Maharashtra' },
        amenities: [],
        unitConfigurations: [],
        media: [],
        isFeatured: true,
      });

      expect(result).toBeDefined();
    });
  });

  describe('getProjects', () => {
    it('should return paginated list of projects with metadata', async () => {
      const mockProjects = [{ _id: validProjectId, name: 'Project Alpha' }];
      const findChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProjects),
      };
      (Project.find as jest.Mock).mockReturnValue(findChain);
      (Project.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await ProjectService.getProjects({
        city: 'Bangalore',
        projectType: 'residential',
        status: 'under_construction',
        minPrice: 5000000,
        maxPrice: 15000000,
        isFeatured: true,
        page: 1,
        limit: 10,
        sort: 'featured',
      });

      expect(Project.find).toHaveBeenCalled();
      expect(result.projects).toEqual(mockProjects);
      expect(result.meta).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      });
    });
  });

  describe('getProjectById', () => {
    it('should throw AppError 404 if project is not found', async () => {
      const populateMock = jest.fn().mockResolvedValue(null);
      (Project.findById as jest.Mock).mockReturnValue({ populate: populateMock });

      await expect(ProjectService.getProjectById(validProjectId)).rejects.toThrow(AppError);
    });

    it('should return project if found by valid ObjectId', async () => {
      const fakeProject = { _id: validProjectId, name: 'Grand Horizon' };
      const populateMock = jest.fn().mockResolvedValue(fakeProject);
      (Project.findById as jest.Mock).mockReturnValue({ populate: populateMock });

      const result = await ProjectService.getProjectById(validProjectId);
      expect(result).toEqual(fakeProject);
    });
  });

  describe('getProjectBySlug', () => {
    it('should throw AppError 404 if project slug does not exist', async () => {
      const populateMock = jest.fn().mockResolvedValue(null);
      (Project.findOne as jest.Mock).mockReturnValue({ populate: populateMock });

      await expect(ProjectService.getProjectBySlug('nonexistent-slug')).rejects.toThrow(AppError);
    });

    it('should return project if found by slug', async () => {
      const fakeProject = { _id: validProjectId, slug: 'grand-horizon-abcd' };
      const populateMock = jest.fn().mockResolvedValue(fakeProject);
      (Project.findOne as jest.Mock).mockReturnValue({ populate: populateMock });

      const result = await ProjectService.getProjectBySlug('grand-horizon-abcd');
      expect(result).toEqual(fakeProject);
    });
  });

  describe('updateProject', () => {
    it('should throw AppError 404 if project not found', async () => {
      (Project.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ProjectService.updateProject(validProjectId, validUserId, 'builder', { name: 'New Name' })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 403 if caller is not the owner and not admin (IDOR Protection)', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: validProjectId,
        builder: validBuilderId,
      });
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(otherUserId),
      });

      await expect(
        ProjectService.updateProject(validProjectId, validUserId, 'builder', { name: 'Hacked Project' })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 403 if caller attempts to transfer project to a builder they do not own', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: validProjectId,
        builder: validBuilderId,
      });
      (Builder.findById as jest.Mock)
        .mockResolvedValueOnce({ _id: validBuilderId, owner: new Types.ObjectId(validUserId) })
        .mockResolvedValueOnce({ _id: targetBuilderId, owner: new Types.ObjectId(otherUserId) });

      await expect(
        ProjectService.updateProject(validProjectId, validUserId, 'builder', {
          builder: targetBuilderId,
        })
      ).rejects.toThrow(AppError);
    });

    it('should update project and synchronize builder metrics on status transition', async () => {
      const mockProject = {
        _id: validProjectId,
        name: 'Grand Horizon',
        status: 'under_construction',
        builder: new Types.ObjectId(validBuilderId),
        save: jest.fn().mockResolvedValue(true),
      };
      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const updated = await ProjectService.updateProject(validProjectId, validUserId, 'builder', {
        status: 'ready_to_move',
      });

      expect(mockProject.status).toBe('ready_to_move');
      expect(mockProject.save).toHaveBeenCalled();
      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: mockProject.builder },
        { $inc: { ongoingProjects: -1, completedProjects: 1 } }
      );
      expect(updated).toBe(mockProject);
    });

    it('should allow admin to update any project without ownership restrictions', async () => {
      const mockProject = {
        _id: validProjectId,
        name: 'Grand Horizon',
        status: 'under_construction',
        builder: new Types.ObjectId(validBuilderId),
        save: jest.fn().mockResolvedValue(true),
      };
      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(otherUserId),
      });

      const updated = await ProjectService.updateProject(validProjectId, 'admin-id', 'admin', {
        name: 'Admin Renamed',
      });

      expect(mockProject.name).toBe('Admin Renamed');
      expect(mockProject.save).toHaveBeenCalled();
      expect(updated).toBe(mockProject);
    });
  });

  describe('deleteProject', () => {
    it('should throw AppError 404 if project not found', async () => {
      (Project.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ProjectService.deleteProject(validProjectId, validUserId, 'builder')
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 403 if competitor tries to delete another builder project', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: validProjectId,
        builder: validBuilderId,
        status: 'under_construction',
      });
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(otherUserId),
      });

      await expect(
        ProjectService.deleteProject(validProjectId, validUserId, 'builder')
      ).rejects.toThrow(AppError);
    });

    it('should delete project and decrement ongoingProjects when ongoing project is deleted', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: validProjectId,
        builder: validBuilderId,
        status: 'under_construction',
      });
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });
      (Project.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      const result = await ProjectService.deleteProject(validProjectId, validUserId, 'builder');

      expect(Project.deleteOne).toHaveBeenCalledWith({ _id: validProjectId });
      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: validBuilderId },
        { $inc: { totalProjects: -1, ongoingProjects: -1 } }
      );
      expect(result.message).toContain('deleted successfully');
    });

    it('should decrement completedProjects when ready_to_move project is deleted', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: validProjectId,
        builder: validBuilderId,
        status: 'ready_to_move',
      });
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });
      (Project.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });
      (Builder.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      await ProjectService.deleteProject(validProjectId, validUserId, 'builder');

      expect(Builder.updateOne).toHaveBeenCalledWith(
        { _id: validBuilderId },
        { $inc: { totalProjects: -1, completedProjects: -1 } }
      );
    });
  });

  describe('getProjectProperties', () => {
    it('should return properties for a project ID', async () => {
      const mockProps = [{ _id: 'prop1', title: 'Unit 101' }];
      const findChain = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProps),
      };
      (Property.find as jest.Mock).mockReturnValue(findChain);
      (Property.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await ProjectService.getProjectProperties(validProjectId, 1, 10);
      expect(result.properties).toEqual(mockProps);
      expect(result.meta.total).toBe(1);
    });
  });
});
