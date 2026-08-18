import { Project } from './project.model';
import { Builder } from '../builder/builder.model';
import { Property } from '../property/property.model';
import { CreateProjectInput, UpdateProjectInput, ProjectQueryInput } from './project.validator';
import { AppError, createSafeSearchRegExp } from '../../utils';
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

    const project = await Project.create({
      ...input,
      slug,
      builder: new Types.ObjectId(builderId),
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
        .populate('builder', 'name slug logo city rating isVerified')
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

  static async getProjectById(id: string) {
    let project = null;
    if (Types.ObjectId.isValid(id)) {
      project = await Project.findById(id).populate(
        'builder',
        'name slug logo description establishedYear totalProjects completedProjects ongoingProjects rating city isVerified contactEmail contactPhone website'
      );
    }
    if (!project) {
      throw new AppError('Project not found', 404);
    }
    return project;
  }

  static async getProjectBySlug(slug: string) {
    const project = await Project.findOne({ slug: slug.toLowerCase() }).populate(
      'builder',
      'name slug logo description establishedYear totalProjects completedProjects ongoingProjects rating city isVerified contactEmail contactPhone website'
    );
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

    // Verify ownership of the current project's builder
    const currentBuilder = await Builder.findById(project.builder);
    if (!currentBuilder) {
      throw new AppError('Associated builder profile not found', 404);
    }

    if (userRole !== 'admin' && currentBuilder.owner?.toString() !== userId) {
      throw new AppError('Unauthorized: You can only update your own projects', 403);
    }

    // If builder association is being updated, verify caller owns the new builder
    if (input.builder && input.builder !== project.builder.toString()) {
      const newBuilder = await Builder.findById(input.builder);
      if (!newBuilder) {
        throw new AppError('Target builder profile not found', 404);
      }
      if (userRole !== 'admin' && newBuilder.owner?.toString() !== userId) {
        throw new AppError('Unauthorized: You do not own the target builder profile', 403);
      }
    }

    const previousStatus = project.status;
    const newStatus = input.status;

    Object.assign(project, input);
    if (input.builder) {
      project.builder = new Types.ObjectId(input.builder);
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

    const builder = await Builder.findById(project.builder);
    if (userRole !== 'admin' && builder?.owner?.toString() !== userId) {
      throw new AppError('Unauthorized: You can only delete your own projects', 403);
    }

    const isCompleted = project.status === 'ready_to_move';

    await Project.deleteOne({ _id: id });

    // Decrement builder statistics
    if (builder) {
      await Builder.updateOne(
        { _id: project.builder },
        {
          $inc: {
            totalProjects: -1,
            ...(isCompleted ? { completedProjects: -1 } : { ongoingProjects: -1 }),
          },
        }
      );
    }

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
      .populate('builder', 'name slug logo')
      .limit(6);
    return comparables;
  }

  static async getProjectStats() {
    const [total, upcoming, underConstruction, completed] = await Promise.all([
      Project.countDocuments(),
      Project.countDocuments({ status: 'upcoming' }),
      Project.countDocuments({ status: 'under_construction' }),
      Project.countDocuments({ status: 'ready_to_move' }),
    ]);
    return { total, upcoming, underConstruction, completed };
  }
}

