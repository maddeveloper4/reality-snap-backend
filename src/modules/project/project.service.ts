import { Project } from './project.model';
import { Builder } from '../builder/builder.model';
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

  static async createProject(input: CreateProjectInput) {
    const builder = await Builder.findById(input.builder);
    if (!builder) {
      throw new AppError('Associated builder profile not found', 404);
    }

    const slug = this.generateSlug(input.name);

    const project = await Project.create({
      ...input,
      slug,
      builder: new Types.ObjectId(input.builder),
    });

    // Increment builder total & ongoing projects
    await Builder.updateOne(
      { _id: input.builder },
      { $inc: { totalProjects: 1, ongoingProjects: 1 } }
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

    if (query.projectType) {
      filter.projectType = query.projectType;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      filter.$or = [{ name: safeRegex }, { 'address.city': safeRegex }, { description: safeRegex }];
    }

    const skip = (query.page - 1) * query.limit;

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('builder', 'name logo city rating')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Project.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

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
    const project = await Project.findById(id).populate('builder');
    if (!project) {
      throw new AppError('Project not found', 404);
    }
    return project;
  }

  static async updateProject(id: string, input: UpdateProjectInput) {
    const project = await Project.findById(id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    Object.assign(project, input);
    await project.save();

    return project;
  }
}
