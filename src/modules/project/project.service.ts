import { Project, IProjectDocument } from './project.model';
import { Builder } from '../builder/builder.model';
import { Property } from '../property/property.model';
import { Lead } from '../lead/lead.model';
import {
  CreateProjectInput,
  UpdateProjectInput,
  ProjectQueryInput,
  AddMilestoneInput,
  UpdateMilestoneInput,
  AddFloorPlanInput,
  AddBankPartnerInput,
  AddDocumentInput,
  BookSiteVisitInput,
  UpdateSiteVisitStatusInput,
  ProjectPolygonSearchInput,
} from './project.validator';
import {
  AppError,
  createSafeSearchRegExp,
  validateClosedPolygonRing,
  calculateParcelMetrics,
} from '../../utils';
import { Types } from 'mongoose';

export class ProjectService {
  private static generateSlug(name: string): string {
    const cleanName = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${cleanName}-${randomSuffix}`;
  }

  private static async verifyBuilderOwnership(
    builderId: Types.ObjectId | string,
    userId: string,
    userRole: string
  ) {
    if (userRole === 'admin') return true;
    const builder = await Builder.findById(builderId);
    if (!builder) {
      throw new AppError('Associated builder profile not found', 404);
    }
    if (builder.owner?.toString() !== userId) {
      throw new AppError('Unauthorized: You do not own this builder profile', 403);
    }
    return true;
  }

  static async createProject(userId: string, userRole: string, input: CreateProjectInput) {
    let builderId = input.builder;
    let builder = null;

    if (builderId) {
      builder = await Builder.findById(builderId);
    } else {
      builder = await Builder.findOne({ owner: new Types.ObjectId(userId) });
      if (!builder) {
        // Auto-create builder profile if none exists for this builder user
        builder = await Builder.create({
          name: input.name + ' Developer',
          city: input.address?.city || 'Hyderabad',
          owner: new Types.ObjectId(userId),
        });
      }
      builderId = builder._id.toString();
    }

    if (!builder) {
      throw new AppError('Associated builder profile not found', 404);
    }

    if (userRole !== 'admin' && builder.owner?.toString() !== userId) {
      throw new AppError('Unauthorized: You do not own this builder profile', 403);
    }

    const slug = this.generateSlug(input.name);

    // Compute parcel polygon area if polygon provided
    let parcelAreaSqm = input.parcelAreaSqm;
    let parcelAreaSqFt = input.parcelAreaSqFt;

    if (input.parcelPolygon && input.parcelPolygon.coordinates && input.parcelPolygon.coordinates.length > 0) {
      const ring = input.parcelPolygon.coordinates[0];
      if (ring && ring.length >= 4) {
        const validation = validateClosedPolygonRing(ring);
        if (!validation.isValid) {
          throw new AppError(validation.error || 'Invalid parcel polygon coordinates', 400);
        }
        const metrics = calculateParcelMetrics(input.parcelPolygon.coordinates);
        parcelAreaSqm = metrics.sqm;
        parcelAreaSqFt = metrics.sqft;
      }
    }

    const project = await Project.create({
      ...input,
      slug,
      builder: new Types.ObjectId(builderId),
      parcelAreaSqm,
      parcelAreaSqFt,
      reraNumber: input.reraNumber || input.reraDetails?.reraNumber,
    });

    // Synchronize builder statistics based on project status
    const isCompleted = input.status === 'ready_to_move';
    await Builder.updateOne(
      { _id: builderId },
      {
        $inc: {
          totalProjects: 1,
          ...(isCompleted ? { completedProjects: 1 } : { ongoingProjects: 1 }),
        },
      }
    );

    return project;
  }

  static async getProjects(query: ProjectQueryInput) {
    const filter: Record<string, any> = {};

    if (query.builder) {
      filter.builder = new Types.ObjectId(query.builder);
    }

    if (query.city) {
      filter['address.city'] = createSafeSearchRegExp(query.city);
    }

    if (query.locality) {
      filter['address.locality'] = createSafeSearchRegExp(query.locality);
    }

    if (query.projectType) {
      filter.projectType = query.projectType;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.isFeatured !== undefined) {
      filter.isFeatured = query.isFeatured;
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const priceElemMatch: Record<string, any> = {};
      if (query.minPrice !== undefined) {
        priceElemMatch.maxPrice = { $gte: query.minPrice };
      }
      if (query.maxPrice !== undefined) {
        priceElemMatch.minPrice = { $lte: query.maxPrice };
      }
      filter.unitConfigurations = { $elemMatch: priceElemMatch };
    }

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      filter.$or = [
        { name: safeRegex },
        { 'address.city': safeRegex },
        { 'address.locality': safeRegex },
        { description: safeRegex },
      ];
    }

    let sortOption: Record<string, any> = { createdAt: -1 };
    switch (query.sort) {
      case 'oldest':
        sortOption = { createdAt: 1 };
        break;
      case 'name_asc':
        sortOption = { name: 1 };
        break;
      case 'name_desc':
        sortOption = { name: -1 };
        break;
      case 'featured':
        sortOption = { isFeatured: -1, createdAt: -1 };
        break;
      case 'price_asc':
        sortOption = { 'unitConfigurations.minPrice': 1 };
        break;
      case 'price_desc':
        sortOption = { 'unitConfigurations.maxPrice': -1 };
        break;
      case 'newest':
      default:
        sortOption = { createdAt: -1 };
        break;
    }

    const skip = (query.page - 1) * query.limit;

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('builder', 'name slug logo city rating isVerified establishedYear')
        .sort(sortOption)
        .skip(skip)
        .limit(query.limit),
      Project.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit) || 1;

    return {
      projects,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async getProjectById(id: string, incrementView = true) {
    let project = null;
    if (Types.ObjectId.isValid(id)) {
      if (incrementView) {
        project = await Project.findByIdAndUpdate(
          id,
          { $inc: { viewsCount: 1 } },
          { new: true }
        ).populate(
          'builder',
          'name slug logo description establishedYear totalProjects completedProjects ongoingProjects rating city isVerified contactEmail contactPhone website'
        );
      } else {
        project = await Project.findById(id).populate(
          'builder',
          'name slug logo description establishedYear totalProjects completedProjects ongoingProjects rating city isVerified contactEmail contactPhone website'
        );
      }
    } else {
      return this.getProjectBySlug(id, incrementView);
    }
    if (!project) {
      throw new AppError('Project not found', 404);
    }
    return project;
  }

  static async getProjectBySlug(slug: string, incrementView = true) {
    let project = null;
    if (incrementView) {
      project = await Project.findOneAndUpdate(
        { slug: slug.toLowerCase() },
        { $inc: { viewsCount: 1 } },
        { new: true }
      ).populate(
        'builder',
        'name slug logo description establishedYear totalProjects completedProjects ongoingProjects rating city isVerified contactEmail contactPhone website'
      );
    } else {
      project = await Project.findOne({ slug: slug.toLowerCase() }).populate(
        'builder',
        'name slug logo description establishedYear totalProjects completedProjects ongoingProjects rating city isVerified contactEmail contactPhone website'
      );
    }
    if (!project) {
      throw new AppError('Project not found', 404);
    }
    return project;
  }

  static async updateProject(
    id: string,
    userId: string,
    userRole: string,
    input: UpdateProjectInput
  ) {
    const project = await Project.findById(id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    // If builder association is being updated, verify caller owns the new builder
    if (input.builder && input.builder !== project.builder.toString()) {
      await this.verifyBuilderOwnership(input.builder, userId, userRole);
    }

    const previousStatus = project.status;
    const newStatus = input.status;

    // Recalculate parcel metrics if polygon is being updated
    if (input.parcelPolygon && input.parcelPolygon.coordinates && input.parcelPolygon.coordinates.length > 0) {
      const ring = input.parcelPolygon.coordinates[0];
      if (ring && ring.length >= 4) {
        const validation = validateClosedPolygonRing(ring);
        if (!validation.isValid) {
          throw new AppError(validation.error || 'Invalid parcel polygon coordinates', 400);
        }
        const metrics = calculateParcelMetrics(input.parcelPolygon.coordinates);
        project.parcelAreaSqm = metrics.sqm;
        project.parcelAreaSqFt = metrics.sqft;
      }
    }

    Object.assign(project, input);
    if (input.builder) {
      project.builder = new Types.ObjectId(input.builder);
    }
    if (input.reraDetails?.reraNumber) {
      project.reraNumber = input.reraDetails.reraNumber;
    }
    await project.save();

    // Adjust builder project metrics if status transitioned
    if (newStatus && newStatus !== previousStatus) {
      const wasCompleted = previousStatus === 'ready_to_move';
      const isNowCompleted = newStatus === 'ready_to_move';

      if (!wasCompleted && isNowCompleted) {
        // Moved from upcoming/under_construction -> ready_to_move
        await Builder.updateOne(
          { _id: project.builder },
          { $inc: { ongoingProjects: -1, completedProjects: 1 } }
        );
      } else if (wasCompleted && !isNowCompleted) {
        // Moved from ready_to_move -> upcoming/under_construction
        await Builder.updateOne(
          { _id: project.builder },
          { $inc: { completedProjects: -1, ongoingProjects: 1 } }
        );
      }
    }

    return project;
  }

  static async deleteProject(id: string, userId: string, userRole: string) {
    const project = await Project.findById(id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const isCompleted = project.status === 'ready_to_move';
    const builderId = project.builder;

    await Project.deleteOne({ _id: id });

    // Decrement builder statistics
    await Builder.updateOne(
      { _id: builderId },
      {
        $inc: {
          totalProjects: -1,
          ...(isCompleted ? { completedProjects: -1 } : { ongoingProjects: -1 }),
        },
      }
    );

    return { message: 'Project deleted successfully' };
  }

  static async getProjectProperties(projectIdOrSlug: string, page = 1, limit = 10) {
    let projectId: Types.ObjectId | null = null;
    if (Types.ObjectId.isValid(projectIdOrSlug)) {
      projectId = new Types.ObjectId(projectIdOrSlug);
    } else {
      const project = await Project.findOne({ slug: projectIdOrSlug.toLowerCase() });
      if (!project) {
        throw new AppError('Project not found', 404);
      }
      projectId = project._id as Types.ObjectId;
    }

    const skip = (page - 1) * limit;
    const [properties, total] = await Promise.all([
      Property.find({ project: projectId, status: 'available' })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Property.countDocuments({ project: projectId, status: 'available' }),
    ]);

    return {
      properties,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getMyProjects(userId: string) {
    const builder = await Builder.findOne({ owner: new Types.ObjectId(userId) });
    if (!builder) {
      return { projects: [], meta: { page: 1, limit: 50, total: 0, totalPages: 0 } };
    }
    const projects = await Project.find({ builder: builder._id })
      .populate('builder', 'name slug logo')
      .sort({ createdAt: -1 });
    return {
      projects,
      meta: {
        page: 1,
        limit: projects.length,
        total: projects.length,
        totalPages: 1,
      },
    };
  }

  static async getComparableProjects(projectIdOrSlug: string) {
    let project = null;
    if (Types.ObjectId.isValid(projectIdOrSlug)) {
      project = await Project.findById(projectIdOrSlug);
    } else {
      project = await Project.findOne({ slug: projectIdOrSlug.toLowerCase() });
    }
    if (!project) throw new AppError('Project not found', 404);

    const comparables = await Project.find({
      _id: { $ne: project._id },
      $or: [
        { 'address.locality': project.address.locality },
        { 'address.city': project.address.city, projectType: project.projectType },
      ],
    })
      .populate('builder', 'name slug logo rating isVerified')
      .limit(6);
    return comparables;
  }

  static async getProjectStats() {
    const [total, upcoming, underConstruction, completed, cities, builders] = await Promise.all([
      Project.countDocuments(),
      Project.countDocuments({ status: 'upcoming' }),
      Project.countDocuments({ status: 'under_construction' }),
      Project.countDocuments({ status: 'ready_to_move' }),
      Project.distinct('address.city'),
      Project.distinct('builder'),
    ]);
    return {
      total,
      upcoming,
      underConstruction,
      completed,
      totalCities: cities.length,
      totalBuilders: builders.length,
    };
  }

  // Polygon Search across Projects
  static async searchProjectsByPolygon(input: ProjectPolygonSearchInput) {
    validateClosedPolygonRing(input.polygon);
    const coordinates = [input.polygon];

    const filter: Record<string, any> = {
      $or: [
        {
          parcelPolygon: {
            $geoIntersects: {
              $geometry: {
                type: 'Polygon',
                coordinates,
              },
            },
          },
        },
        {
          location: {
            $geoWithin: {
              $geometry: {
                type: 'Polygon',
                coordinates,
              },
            },
          },
        },
      ],
    };

    if (input.projectType) {
      filter.projectType = input.projectType;
    }
    if (input.status) {
      filter.status = input.status;
    }

    const skip = (input.page - 1) * input.limit;
    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('builder', 'name slug logo rating isVerified')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(input.limit),
      Project.countDocuments(filter),
    ]);

    return {
      projects,
      meta: {
        page: input.page,
        limit: input.limit,
        total,
        totalPages: Math.ceil(total / input.limit) || 1,
      },
    };
  }

  // Side-by-side Project Comparison
  static async compareProjects(projectIds: string[]) {
    const objectIds = projectIds.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    const slugs = projectIds.filter((id) => !Types.ObjectId.isValid(id));

    const projects = await Project.find({
      $or: [{ _id: { $in: objectIds } }, { slug: { $in: slugs } }],
    }).populate(
      'builder',
      'name slug logo rating establishedYear isVerified totalProjects completedProjects'
    );

    if (projects.length === 0) {
      throw new AppError('None of the specified projects were found for comparison', 404);
    }

    const comparisonItems = projects.map((p) => {
      const minPrice = p.priceRange?.min || (p.unitConfigurations.length ? Math.min(...p.unitConfigurations.map((u) => u.minPrice)) : 0);
      const maxPrice = p.priceRange?.max || (p.unitConfigurations.length ? Math.max(...p.unitConfigurations.map((u) => u.maxPrice)) : 0);
      const minArea = p.unitConfigurations.length ? Math.min(...p.unitConfigurations.map((u) => u.minAreaSqFt)) : 0;
      const maxArea = p.unitConfigurations.length ? Math.max(...p.unitConfigurations.map((u) => u.maxAreaSqFt)) : 0;

      return {
        id: p._id,
        name: p.name,
        slug: p.slug,
        builder: p.builder,
        projectType: p.projectType,
        status: p.status,
        possessionDate: p.possessionDate,
        reraNumber: p.reraNumber || p.reraDetails?.reraNumber,
        reraApproved: p.reraDetails?.reraApproved ?? Boolean(p.reraNumber),
        priceRange: { min: minPrice, max: maxPrice },
        areaRangeSqFt: { min: minArea, max: maxArea },
        totalUnits: p.totalUnits,
        availableUnits: p.availableUnits,
        address: p.address,
        amenities: p.amenities,
        unitConfigurationsCount: p.unitConfigurations.length,
        unitConfigurations: p.unitConfigurations,
        bankPartners: p.bankPartners.map((bp) => ({
          name: bp.name,
          maxLoanPercentage: bp.maxLoanPercentage,
          startingRoi: bp.startingRoi,
          preApproved: bp.preApproved,
        })),
        milestonesCount: p.milestones.length,
        completedMilestones: p.milestones.filter((m) => m.status === 'completed').length,
        specifications: p.specifications,
        rating: p.rating,
        reviewCount: p.reviewCount,
        mediaUrl: p.media?.[0]?.url,
      };
    });

    // Compute common amenities and unique feature matrix
    const allAmenities = Array.from(new Set(projects.flatMap((p) => p.amenities || [])));

    return {
      projects: comparisonItems,
      comparisonMatrix: {
        totalCompared: projects.length,
        allAvailableAmenities: allAmenities,
      },
    };
  }

  // Automated Dynamic PDF Brochure Generator
  static async generateBrochure(projectIdOrSlug: string): Promise<{ buffer: Buffer; filename: string }> {
    let project: IProjectDocument | null = null;
    if (Types.ObjectId.isValid(projectIdOrSlug)) {
      project = await Project.findById(projectIdOrSlug).populate('builder');
    } else {
      project = await Project.findOne({ slug: projectIdOrSlug.toLowerCase() }).populate('builder');
    }

    if (!project) {
      throw new AppError('Project not found for brochure generation', 404);
    }

    const builderName = (project.builder as any)?.name || 'Verified Developer';
    const cleanProjectName = project.name.replace(/[^a-zA-Z0-9 ]/g, '');
    const filename = `${cleanProjectName.toLowerCase().replace(/\s+/g, '_')}_brochure.pdf`;

    // Construct valid PDF 1.4 binary stream
    const lines: string[] = [
      `============================================================`,
      `REALITY SNAP -- OFFICIAL PROJECT BROCHURE`,
      `============================================================`,
      ``,
      `PROJECT: ${project.name.toUpperCase()}`,
      `DEVELOPER: ${builderName}`,
      `STATUS: ${project.status.toUpperCase().replace('_', ' ')}`,
      `PROJECT TYPE: ${project.projectType.toUpperCase()}`,
      `LOCATION: ${project.address.locality}, ${project.address.city}, ${project.address.state} (${project.address.pincode || 'N/A'})`,
      `RERA NUMBER: ${project.reraNumber || project.reraDetails?.reraNumber || 'Applied / In Process'}`,
      `POSSESSION: ${project.possessionDate ? new Date(project.possessionDate).toDateString() : 'On Schedule'}`,
      ``,
      `------------------------------------------------------------`,
      `PROJECT OVERVIEW & HIGHLIGHTS`,
      `------------------------------------------------------------`,
      `${project.description.slice(0, 500)}...`,
      ``,
      `------------------------------------------------------------`,
      `UNIT CONFIGURATIONS & PRICING`,
      `------------------------------------------------------------`,
    ];

    if (project.unitConfigurations && project.unitConfigurations.length > 0) {
      for (const config of project.unitConfigurations) {
        lines.push(
          `* ${config.name} | Area: ${config.minAreaSqFt} - ${config.maxAreaSqFt} sq.ft | Price: INR ${(config.minPrice / 100000).toFixed(1)}L - ${(config.maxPrice / 100000).toFixed(1)}L`
        );
      }
    } else {
      lines.push(`* Customized Residential & Commercial Floor Plans Available On Request`);
    }

    lines.push(``);
    lines.push(`------------------------------------------------------------`);
    lines.push(`APPROVED BANK FINANCING PARTNERS`);
    lines.push(`------------------------------------------------------------`);

    if (project.bankPartners && project.bankPartners.length > 0) {
      for (const bank of project.bankPartners) {
        lines.push(`* ${bank.name} -- Up to ${bank.maxLoanPercentage || 80}% Loan | Starting ROI: ${bank.startingRoi || 8.5}%`);
      }
    } else {
      lines.push(`* Leading Nationalized & Private Banks (SBI, HDFC, ICICI, Axis Bank)`);
    }

    lines.push(``);
    lines.push(`------------------------------------------------------------`);
    lines.push(`AMENITIES & LIFESTYLE FEATURES`);
    lines.push(`------------------------------------------------------------`);
    lines.push(project.amenities && project.amenities.length > 0 ? project.amenities.join(', ') : 'Clubhouse, Swimming Pool, 24x7 Security, Landscaped Gardens');

    lines.push(``);
    lines.push(`------------------------------------------------------------`);
    lines.push(`DISCLAIMER`);
    lines.push(`------------------------------------------------------------`);
    lines.push(`Generated dynamically via Reality Snap Platform. All details subject to developer verification.`);

    // Build PDF stream
    const streamContent = `BT\n/F1 10 Tf\n40 750 Td\n14 TL\n` +
      lines.map((l) => `(${l.replace(/[\(\)\\]/g, '')}) '`).join('\n') +
      `\nET`;

    const streamLength = Buffer.byteLength(streamContent);

    const pdfData = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length ${streamLength} >>
stream
${streamContent}
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000234 00000 n 
0000000${(300 + streamLength).toString().padStart(5, '0')} 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
${400 + streamLength}
%%EOF`;

    return {
      buffer: Buffer.from(pdfData, 'utf-8'),
      filename,
    };
  }

  // Site Visit Booking & Scheduling
  static async bookSiteVisit(
    projectId: string,
    userId: string | undefined,
    input: BookSiteVisitInput
  ) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const visit = {
      _id: new Types.ObjectId(),
      user: userId ? new Types.ObjectId(userId) : undefined,
      name: input.name,
      email: input.email.toLowerCase(),
      phone: input.phone,
      preferredDate: new Date(input.preferredDate),
      preferredTimeSlot: input.preferredTimeSlot,
      attendeesCount: input.attendeesCount || 1,
      notes: input.notes,
      status: 'scheduled' as const,
      createdAt: new Date(),
    };

    project.siteVisits.push(visit as any);
    project.siteVisitsCount = (project.siteVisitsCount || 0) + 1;
    project.inquiriesCount = (project.inquiriesCount || 0) + 1;
    await project.save();

    // Auto-create CRM Lead record for builder visibility
    try {
      await Lead.create({
        project: project._id,
        buyer: userId ? new Types.ObjectId(userId) : undefined,
        name: input.name,
        email: input.email.toLowerCase(),
        phone: input.phone,
        message: `Site visit scheduled for ${new Date(input.preferredDate).toDateString()} (${input.preferredTimeSlot}) - ${input.attendeesCount} attendees. Notes: ${input.notes || 'None'}`,
        status: 'new',
        city: project.address.city,
        locality: project.address.locality,
      });
    } catch {
      // Non-blocking lead creation fallback
    }

    return visit;
  }

  static async getSiteVisits(
    projectId: string,
    userId: string,
    userRole: string,
    page = 1,
    limit = 20,
    status?: string
  ) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    let visits = project.siteVisits || [];
    if (status) {
      visits = visits.filter((v) => v.status === status);
    }

    // Sort newest first
    visits.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = visits.length;
    const startIndex = (page - 1) * limit;
    const paginatedVisits = visits.slice(startIndex, startIndex + limit);

    return {
      visits: paginatedVisits,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async updateSiteVisitStatus(
    projectId: string,
    visitId: string,
    userId: string,
    userRole: string,
    input: UpdateSiteVisitStatusInput
  ) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const visit = project.siteVisits.find((v) => v._id?.toString() === visitId);
    if (!visit) {
      throw new AppError('Site visit appointment not found', 404);
    }

    visit.status = input.status;
    await project.save();

    return visit;
  }

  // Sub-resource: Construction Timeline Milestones
  static async addMilestone(
    projectId: string,
    userId: string,
    userRole: string,
    input: AddMilestoneInput
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const milestone = {
      _id: new Types.ObjectId(),
      ...input,
      targetDate: new Date(input.targetDate),
      completionDate: input.completionDate ? new Date(input.completionDate) : undefined,
    };

    project.milestones.push(milestone as any);
    await project.save();
    return milestone;
  }

  static async updateMilestone(
    projectId: string,
    milestoneId: string,
    userId: string,
    userRole: string,
    input: UpdateMilestoneInput
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const milestone = project.milestones.find((m) => m._id?.toString() === milestoneId);
    if (!milestone) throw new AppError('Milestone not found', 404);

    Object.assign(milestone, input);
    if (input.targetDate) milestone.targetDate = new Date(input.targetDate);
    if (input.completionDate) milestone.completionDate = new Date(input.completionDate);

    await project.save();
    return milestone;
  }

  static async deleteMilestone(
    projectId: string,
    milestoneId: string,
    userId: string,
    userRole: string
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    project.milestones = project.milestones.filter((m) => m._id?.toString() !== milestoneId) as any;
    await project.save();
    return { message: 'Milestone removed successfully' };
  }

  // Sub-resource: Floor Plans
  static async addFloorPlan(
    projectId: string,
    userId: string,
    userRole: string,
    input: AddFloorPlanInput
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const floorPlan = {
      _id: new Types.ObjectId(),
      ...input,
    };

    project.floorPlans.push(floorPlan as any);
    await project.save();
    return floorPlan;
  }

  static async deleteFloorPlan(
    projectId: string,
    floorPlanId: string,
    userId: string,
    userRole: string
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    project.floorPlans = project.floorPlans.filter((fp) => fp._id?.toString() !== floorPlanId) as any;
    await project.save();
    return { message: 'Floor plan removed successfully' };
  }

  // Sub-resource: Bank Partners
  static async addBankPartner(
    projectId: string,
    userId: string,
    userRole: string,
    input: AddBankPartnerInput
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const partner = {
      _id: new Types.ObjectId(),
      ...input,
    };

    project.bankPartners.push(partner as any);
    await project.save();
    return partner;
  }

  static async deleteBankPartner(
    projectId: string,
    partnerId: string,
    userId: string,
    userRole: string
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    project.bankPartners = project.bankPartners.filter((bp) => bp._id?.toString() !== partnerId) as any;
    await project.save();
    return { message: 'Bank partner removed successfully' };
  }

  // Sub-resource: Documents
  static async addDocument(
    projectId: string,
    userId: string,
    userRole: string,
    input: AddDocumentInput
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const doc = {
      _id: new Types.ObjectId(),
      ...input,
      uploadedAt: new Date(),
    };

    project.documents.push(doc as any);
    await project.save();
    return doc;
  }

  static async deleteDocument(
    projectId: string,
    documentId: string,
    userId: string,
    userRole: string
  ) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    project.documents = project.documents.filter((d) => d._id?.toString() !== documentId) as any;
    await project.save();
    return { message: 'Document removed successfully' };
  }

  // Project Analytics & Performance
  static async getProjectAnalytics(projectId: string, userId: string, userRole: string) {
    const project = await Project.findById(projectId);
    if (!project) throw new AppError('Project not found', 404);
    await this.verifyBuilderOwnership(project.builder, userId, userRole);

    const siteVisits = project.siteVisits || [];
    const visitsByStatus = {
      scheduled: siteVisits.filter((v) => v.status === 'scheduled').length,
      completed: siteVisits.filter((v) => v.status === 'completed').length,
      cancelled: siteVisits.filter((v) => v.status === 'cancelled').length,
      no_show: siteVisits.filter((v) => v.status === 'no_show').length,
    };

    const leadCount = await Lead.countDocuments({ project: project._id });

    return {
      projectId: project._id,
      name: project.name,
      viewsCount: project.viewsCount || 0,
      inquiriesCount: project.inquiriesCount || 0,
      siteVisitsCount: project.siteVisitsCount || 0,
      totalLeadsGenerated: leadCount,
      visitsByStatus,
      rating: project.rating || 0,
      reviewCount: project.reviewCount || 0,
    };
  }
}
