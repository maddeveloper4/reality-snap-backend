import { ProjectService } from '../../src/modules/project/project.service';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Property } from '../../src/modules/property/property.model';
import { Lead } from '../../src/modules/lead/lead.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/builder/builder.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/lead/lead.model');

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
          floorPlans: [],
          milestones: [],
          bankPartners: [],
          documents: [],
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
          floorPlans: [],
          milestones: [],
          bankPartners: [],
          documents: [],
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
        floorPlans: [],
        milestones: [],
        bankPartners: [],
        documents: [],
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
  });

  describe('updateProject', () => {
    it('should throw AppError 404 if project not found', async () => {
      (Project.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ProjectService.updateProject(validProjectId, validUserId, 'builder', {
          name: 'Renamed Project',
        })
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 403 if user does not own current builder profile', async () => {
      (Project.findById as jest.Mock).mockResolvedValue({
        _id: validProjectId,
        builder: validBuilderId,
      });
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(otherUserId),
      });

      await expect(
        ProjectService.updateProject(validProjectId, validUserId, 'builder', {
          name: 'Renamed Project',
        })
      ).rejects.toThrow(AppError);
    });

    it('should update project successfully', async () => {
      const mockProject = {
        _id: validProjectId,
        builder: validBuilderId,
        status: 'under_construction',
        name: 'Old Name',
        save: jest.fn().mockResolvedValue(true),
      };
      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });

      const updated = await ProjectService.updateProject(validProjectId, validUserId, 'builder', {
        name: 'New Name',
      });

      expect(mockProject.name).toBe('New Name');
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
  });

  describe('compareProjects', () => {
    it('should return side-by-side comparison data for valid project IDs', async () => {
      const mockProjects = [
        {
          _id: new Types.ObjectId(),
          name: 'Project Alpha',
          slug: 'project-alpha',
          builder: { name: 'Prestige', rating: 4.8 },
          projectType: 'residential',
          status: 'under_construction',
          unitConfigurations: [
            { name: '2 BHK', minPrice: 8000000, maxPrice: 9500000, minAreaSqFt: 1100, maxAreaSqFt: 1300 },
          ],
          amenities: ['Pool', 'Gym'],
          bankPartners: [{ name: 'HDFC', maxLoanPercentage: 80, startingRoi: 8.5 }],
          milestones: [{ status: 'completed' }, { status: 'in_progress' }],
        },
        {
          _id: new Types.ObjectId(),
          name: 'Project Beta',
          slug: 'project-beta',
          builder: { name: 'Godrej', rating: 4.6 },
          projectType: 'residential',
          status: 'ready_to_move',
          unitConfigurations: [
            { name: '3 BHK', minPrice: 12000000, maxPrice: 15000000, minAreaSqFt: 1600, maxAreaSqFt: 2000 },
          ],
          amenities: ['Gym', 'Clubhouse'],
          bankPartners: [{ name: 'SBI', maxLoanPercentage: 85, startingRoi: 8.4 }],
          milestones: [{ status: 'completed' }],
        },
      ];

      (Project.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockProjects),
      });

      const result = await ProjectService.compareProjects(['project-alpha', 'project-beta']);

      expect(result.projects).toHaveLength(2);
      expect(result.comparisonMatrix.totalCompared).toBe(2);
      expect(result.comparisonMatrix.allAvailableAmenities).toContain('Pool');
      expect(result.comparisonMatrix.allAvailableAmenities).toContain('Gym');
      expect(result.comparisonMatrix.allAvailableAmenities).toContain('Clubhouse');
    });
  });

  describe('generateBrochure', () => {
    it('should return a valid PDF buffer and filename', async () => {
      const mockProject = {
        _id: validProjectId,
        name: 'Grand Horizon',
        slug: 'grand-horizon',
        builder: { name: 'Prestige Group' },
        description: 'Luxury apartments in city center',
        projectType: 'residential',
        status: 'under_construction',
        address: { locality: 'Whitefield', city: 'Bangalore', state: 'Karnataka', pincode: '560066' },
        unitConfigurations: [
          { name: '2 BHK', minAreaSqFt: 1200, maxAreaSqFt: 1400, minPrice: 9000000, maxPrice: 11000000 },
        ],
        bankPartners: [{ name: 'HDFC Bank', maxLoanPercentage: 80, startingRoi: 8.5 }],
        amenities: ['Clubhouse', 'Swimming Pool'],
      };

      (Project.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockProject),
      });

      const result = await ProjectService.generateBrochure(validProjectId);

      expect(result.buffer).toBeInstanceOf(Buffer);
      expect(result.filename).toContain('grand_horizon_brochure.pdf');
      expect(result.buffer.toString('utf-8')).toContain('%PDF-1.4');
    });
  });

  describe('bookSiteVisit & Site Visits Tracking', () => {
    it('should book site visit, increment counters and record lead', async () => {
      const mockProject = {
        _id: validProjectId,
        name: 'Grand Horizon',
        address: { city: 'Bangalore', locality: 'Whitefield' },
        siteVisits: [] as any[],
        siteVisitsCount: 0,
        inquiriesCount: 0,
        save: jest.fn().mockResolvedValue(true),
      };

      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Lead.create as jest.Mock).mockResolvedValue({ _id: 'lead1' });

      const visit = await ProjectService.bookSiteVisit(validProjectId, validUserId, {
        name: 'Rohan Sharma',
        email: 'rohan@example.com',
        phone: '9876543210',
        preferredDate: new Date('2026-09-01'),
        preferredTimeSlot: '10:00 AM - 12:00 PM',
        attendeesCount: 2,
        notes: 'Interested in 3BHK high floor',
      });

      expect(mockProject.siteVisits).toHaveLength(1);
      expect(mockProject.siteVisitsCount).toBe(1);
      expect(mockProject.inquiriesCount).toBe(1);
      expect(mockProject.save).toHaveBeenCalled();
      expect(visit.name).toBe('Rohan Sharma');
      expect(visit.status).toBe('scheduled');
    });

    it('should book site visit using project slug', async () => {
      const mockProject = {
        _id: validProjectId,
        name: 'Quos Proident Vitae Gyms',
        slug: 'quos-proident-vitae-gyms',
        address: { city: 'Hyderabad', locality: 'Gachibowli' },
        siteVisits: [] as any[],
        siteVisitsCount: 0,
        inquiriesCount: 0,
        save: jest.fn().mockResolvedValue(true),
      };

      (Project.findOne as jest.Mock).mockResolvedValue(mockProject);
      (Lead.create as jest.Mock).mockResolvedValue({ _id: 'lead2' });

      const visit = await ProjectService.bookSiteVisit('quos-proident-vitae-gyms', validUserId, {
        name: 'Dolorem nemo sint en',
        email: 'jemuq@mailinator.com',
        phone: '+1 (351) 338-9575',
        preferredDate: new Date('2026-08-26'),
        preferredTimeSlot: '9:00 AM',
        notes: 'Necessitatibus moles',
      });

      expect(Project.findOne).toHaveBeenCalledWith({ slug: 'quos-proident-vitae-gyms' });
      expect(mockProject.siteVisits).toHaveLength(1);
      expect(visit.email).toBe('jemuq@mailinator.com');
    });
  });

  describe('Sub-resources: Milestones, Floor Plans, Bank Partners, Documents', () => {
    it('should add and delete construction milestones', async () => {
      const mockProject = {
        _id: validProjectId,
        builder: validBuilderId,
        milestones: [] as any[],
        save: jest.fn().mockResolvedValue(true),
      };
      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });

      // Add Milestone
      const milestone = await ProjectService.addMilestone(validProjectId, validUserId, 'builder', {
        title: 'Foundation Laying',
        targetDate: new Date('2026-10-01'),
        status: 'in_progress',
        order: 1,
      });

      expect(mockProject.milestones).toHaveLength(1);
      expect(milestone.title).toBe('Foundation Laying');
      expect(mockProject.save).toHaveBeenCalled();

      // Delete Milestone
      const milestoneId = milestone._id.toString();
      const delResult = await ProjectService.deleteMilestone(
        validProjectId,
        milestoneId,
        validUserId,
        'builder'
      );
      expect(delResult.message).toContain('removed successfully');
      expect(mockProject.milestones).toHaveLength(0);
    });

    it('should add and delete floor plans', async () => {
      const mockProject = {
        _id: validProjectId,
        builder: validBuilderId,
        floorPlans: [] as any[],
        save: jest.fn().mockResolvedValue(true),
      };
      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });

      const fp = await ProjectService.addFloorPlan(validProjectId, validUserId, 'builder', {
        configurationName: '3 BHK Type A',
        floorPlanImage: 'https://example.com/fp1.png',
        superBuiltUpAreaSqFt: 1850,
      });

      expect(mockProject.floorPlans).toHaveLength(1);
      expect(fp.configurationName).toBe('3 BHK Type A');

      const delFp = await ProjectService.deleteFloorPlan(
        validProjectId,
        fp._id.toString(),
        validUserId,
        'builder'
      );
      expect(delFp.message).toContain('removed successfully');
      expect(mockProject.floorPlans).toHaveLength(0);
    });

    it('should add and delete bank partners', async () => {
      const mockProject = {
        _id: validProjectId,
        builder: validBuilderId,
        bankPartners: [] as any[],
        save: jest.fn().mockResolvedValue(true),
      };
      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });

      const bp = await ProjectService.addBankPartner(validProjectId, validUserId, 'builder', {
        name: 'State Bank of India',
        maxLoanPercentage: 85,
        startingRoi: 8.35,
      });

      expect(mockProject.bankPartners).toHaveLength(1);
      expect(bp.name).toBe('State Bank of India');

      const delBp = await ProjectService.deleteBankPartner(
        validProjectId,
        bp._id.toString(),
        validUserId,
        'builder'
      );
      expect(delBp.message).toContain('removed successfully');
    });
  });

  describe('getProjectAnalytics', () => {
    it('should return comprehensive project analytics and lead stats', async () => {
      const mockProject = {
        _id: validProjectId,
        name: 'Grand Horizon',
        builder: validBuilderId,
        viewsCount: 150,
        inquiriesCount: 25,
        siteVisitsCount: 10,
        rating: 4.8,
        reviewCount: 12,
        siteVisits: [
          { status: 'scheduled' },
          { status: 'scheduled' },
          { status: 'completed' },
          { status: 'cancelled' },
        ],
      };

      (Project.findById as jest.Mock).mockResolvedValue(mockProject);
      (Builder.findById as jest.Mock).mockResolvedValue({
        _id: validBuilderId,
        owner: new Types.ObjectId(validUserId),
      });
      (Lead.countDocuments as jest.Mock).mockResolvedValue(25);

      const analytics = await ProjectService.getProjectAnalytics(
        validProjectId,
        validUserId,
        'builder'
      );

      expect(analytics.viewsCount).toBe(150);
      expect(analytics.inquiriesCount).toBe(25);
      expect(analytics.totalLeadsGenerated).toBe(25);
      expect(analytics.visitsByStatus.scheduled).toBe(2);
      expect(analytics.visitsByStatus.completed).toBe(1);
      expect(analytics.visitsByStatus.cancelled).toBe(1);
    });
  });
});
