import { Builder } from './builder.model';
import { Project } from '../project/project.model';
import {
  CreateBuilderInput,
  UpdateBuilderInput,
  BuilderQueryInput,
  AddBuilderAwardInput,
  AddBuilderAccreditationInput,
  BuilderPortfolioItemInput,
} from './builder.validator';
import { AppError, createSafeSearchRegExp } from '../../utils';
import { Types } from 'mongoose';

export class BuilderService {
  private static generateSlug(name: string): string {
    const cleanName = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${cleanName}-${randomSuffix}`;
  }

  static async createBuilder(userId: string, input: CreateBuilderInput) {
    const slug = this.generateSlug(input.name);

    const builder = await Builder.create({
      ...input,
      slug,
      owner: new Types.ObjectId(userId),
    });

    return builder;
  }

  static async getBuilders(query: BuilderQueryInput) {
    const filter: Record<string, any> = {};

    if (query.city) {
      filter.city = createSafeSearchRegExp(query.city);
    }

    if (query.isVerified !== undefined) {
      filter.isVerified = query.isVerified;
    }

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      filter.$or = [{ name: safeRegex }, { city: safeRegex }, { description: safeRegex }];
    }

    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (query.sort) {
      if (query.sort === '-rating' || query.sort === 'rating_desc') {
        sortOption = { rating: -1, totalProjects: -1 };
      } else if (query.sort === 'rating' || query.sort === 'rating_asc') {
        sortOption = { rating: 1 };
      } else if (query.sort === '-totalProjects' || query.sort === 'projects_desc') {
        sortOption = { totalProjects: -1 };
      } else if (query.sort === 'totalProjects' || query.sort === 'projects_asc') {
        sortOption = { totalProjects: 1 };
      } else if (query.sort === 'newest') {
        sortOption = { createdAt: -1 };
      } else if (query.sort === 'oldest') {
        sortOption = { createdAt: 1 };
      }
    }

    const skip = (query.page - 1) * query.limit;

    const [builders, total] = await Promise.all([
      Builder.find(filter).sort(sortOption).skip(skip).limit(query.limit),
      Builder.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      builders,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async ensureSubdocumentIds(builder: any): Promise<boolean> {
    if (!builder) return false;
    let modified = false;

    if (Array.isArray(builder.awards)) {
      for (const a of builder.awards) {
        if (!a._id) {
          a._id = new Types.ObjectId();
          modified = true;
        }
      }
    }

    if (Array.isArray(builder.accreditations)) {
      for (const acc of builder.accreditations) {
        if (!acc._id) {
          acc._id = new Types.ObjectId();
          modified = true;
        }
      }
    }

    if (Array.isArray(builder.portfolio)) {
      for (const p of builder.portfolio) {
        if (!p._id) {
          p._id = new Types.ObjectId();
          modified = true;
        }
      }
    }

    if (modified) {
      await builder.save();
    }
    return modified;
  }

  static async getBuilderById(id: string) {
    const isObjectId = Types.ObjectId.isValid(id);
    const query = isObjectId ? { _id: id } : { slug: id.toLowerCase() };
    const builder = await Builder.findOne(query);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }
    await this.ensureSubdocumentIds(builder);
    return builder;
  }

  static async getProjectsByBuilder(builderIdOrSlug: string, page = 1, limit = 20) {
    let builderId: Types.ObjectId | null = null;
    if (Types.ObjectId.isValid(builderIdOrSlug)) {
      builderId = new Types.ObjectId(builderIdOrSlug);
    } else {
      const builder = await Builder.findOne({ slug: builderIdOrSlug.toLowerCase() });
      if (!builder) throw new AppError('Builder profile not found', 404);
      builderId = builder._id as Types.ObjectId;
    }
    const skip = (page - 1) * limit;
    const [projects, total] = await Promise.all([
      Project.find({ builder: builderId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Project.countDocuments({ builder: builderId }),
    ]);
    return {
      projects,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getMyBuilderProfile(userId: string) {
    const builder = await Builder.findOne({ owner: new Types.ObjectId(userId) });
    if (builder) {
      await this.ensureSubdocumentIds(builder);
    }
    return builder;
  }

  static async updateBuilder(id: string, userId: string, userRole: string, input: UpdateBuilderInput) {
    const builder = await Builder.findById(id);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to update this builder profile', 403);
    }

    Object.assign(builder, input);
    await builder.save();

    return builder;
  }

  static async deleteBuilder(id: string, userId: string, userRole: string) {
    const builder = await Builder.findById(id);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to delete this builder profile', 403);
    }

    await Builder.deleteOne({ _id: id });
    return { message: 'Builder profile deleted successfully' };
  }

  static async verifyBuilder(id: string, isVerified: boolean, _adminUserId: string) {
    const builder = await Builder.findById(id);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    builder.isVerified = isVerified;
    await builder.save();

    return builder;
  }

  static async addAward(builderId: string, userId: string, userRole: string, input: AddBuilderAwardInput) {
    const builder = await Builder.findById(builderId);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to add awards to this builder profile', 403);
    }

    const awards = builder.awards ? [...builder.awards] : [];

    const award = {
      _id: new Types.ObjectId(),
      title: input.title,
      issuedBy: input.issuedBy,
      year: input.year,
      category: input.category || 'other',
      certificateUrl: input.certificateUrl,
      isVerified: userRole === 'admin',
      createdAt: new Date(),
    };

    awards.push(award as any);
    builder.awards = awards as any;
    await builder.save();

    return {
      builderId,
      award,
      message: 'Builder award added successfully',
    };
  }

  static async removeAward(builderId: string, awardId: string, userId: string, userRole: string) {
    const builder = await Builder.findById(builderId);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to remove awards from this builder profile', 403);
    }

    await this.ensureSubdocumentIds(builder);

    let awardIndex = builder.awards?.findIndex((a) => a._id?.toString() === awardId) ?? -1;
    if (awardIndex === -1 && Array.isArray(builder.awards) && builder.awards.length > 0) {
      const numericIndex = parseInt(awardId, 10);
      if (!isNaN(numericIndex) && numericIndex >= 0 && numericIndex < builder.awards.length) {
        awardIndex = numericIndex;
      }
    }

    if (awardIndex === -1) {
      throw new AppError('Builder award not found', 404);
    }

    builder.awards!.splice(awardIndex, 1);
    await builder.save();

    return { message: 'Builder award removed successfully' };
  }

  static async verifyAward(builderId: string, awardId: string, isVerified: boolean) {
    const builder = await Builder.findById(builderId);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    await this.ensureSubdocumentIds(builder);

    const award = builder.awards?.find((a) => a._id?.toString() === awardId);
    if (!award) {
      throw new AppError('Builder award not found', 404);
    }

    award.isVerified = isVerified;
    await builder.save();

    return {
      awardId,
      isVerified,
      message: `Builder award ${isVerified ? 'verified' : 'unverified'} successfully`,
    };
  }

  static async addAccreditation(
    builderId: string,
    userId: string,
    userRole: string,
    input: AddBuilderAccreditationInput
  ) {
    const builder = await Builder.findById(builderId);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to add accreditations to this builder profile', 403);
    }

    const accreditations = builder.accreditations ? [...builder.accreditations] : [];

    const accreditation = {
      _id: new Types.ObjectId(),
      name: input.name,
      body: input.body,
      certificateUrl: input.certificateUrl,
      validUntil: input.validUntil,
      isVerified: userRole === 'admin',
    };

    accreditations.push(accreditation as any);
    builder.accreditations = accreditations as any;
    await builder.save();

    return {
      builderId,
      accreditation,
      message: 'Builder accreditation added successfully',
    };
  }

  static async removeAccreditation(
    builderId: string,
    accreditationId: string,
    userId: string,
    userRole: string
  ) {
    const builder = await Builder.findById(builderId);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to remove accreditations from this builder profile', 403);
    }

    await this.ensureSubdocumentIds(builder);

    let accreditationIndex =
      builder.accreditations?.findIndex((a) => a._id?.toString() === accreditationId) ?? -1;

    if (accreditationIndex === -1 && Array.isArray(builder.accreditations) && builder.accreditations.length > 0) {
      const numericIndex = parseInt(accreditationId, 10);
      if (!isNaN(numericIndex) && numericIndex >= 0 && numericIndex < builder.accreditations.length) {
        accreditationIndex = numericIndex;
      }
    }

    if (accreditationIndex === -1) {
      throw new AppError('Builder accreditation not found', 404);
    }

    builder.accreditations!.splice(accreditationIndex, 1);
    await builder.save();

    return { message: 'Builder accreditation removed successfully' };
  }

  static async verifyAccreditation(builderId: string, accreditationId: string, isVerified: boolean) {
    const builder = await Builder.findById(builderId);
    if (!builder) {
      throw new AppError('Builder profile not found', 404);
    }

    await this.ensureSubdocumentIds(builder);

    const accreditation = builder.accreditations?.find((a) => a._id?.toString() === accreditationId);
    if (!accreditation) {
      throw new AppError('Builder accreditation not found', 404);
    }

    accreditation.isVerified = isVerified;
    await builder.save();

    return {
      accreditationId,
      isVerified,
      message: `Builder accreditation ${isVerified ? 'verified' : 'unverified'} successfully`,
    };
  }

  static async addPortfolioItem(
    builderId: string,
    userId: string,
    userRole: string,
    input: BuilderPortfolioItemInput
  ) {
    const builder = await Builder.findById(builderId);
    if (!builder) throw new AppError('Builder profile not found', 404);

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only manage your own builder portfolio', 403);
    }

    const portfolio = builder.portfolio || [];
    const newItem = {
      _id: new Types.ObjectId(),
      ...input,
    };
    portfolio.push(newItem as any);
    builder.portfolio = portfolio as any;
    await builder.save();

    return {
      builderId,
      portfolioItem: newItem,
      message: 'Portfolio item added successfully',
    };
  }

  static async updatePortfolioItem(
    builderId: string,
    portfolioId: string,
    userId: string,
    userRole: string,
    input: Partial<BuilderPortfolioItemInput>
  ) {
    const builder = await Builder.findById(builderId);
    if (!builder) throw new AppError('Builder profile not found', 404);

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only manage your own builder portfolio', 403);
    }

    const item = builder.portfolio?.find((p) => p._id?.toString() === portfolioId);
    if (!item) throw new AppError('Portfolio item not found', 404);

    Object.assign(item, input);
    await builder.save();

    return {
      builderId,
      portfolioItem: item,
      message: 'Portfolio item updated successfully',
    };
  }

  static async deletePortfolioItem(
    builderId: string,
    portfolioId: string,
    userId: string,
    userRole: string
  ) {
    const builder = await Builder.findById(builderId);
    if (!builder) throw new AppError('Builder profile not found', 404);

    if (builder.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only manage your own builder portfolio', 403);
    }

    const idx = builder.portfolio?.findIndex((p) => p._id?.toString() === portfolioId) ?? -1;
    if (idx === -1) throw new AppError('Portfolio item not found', 404);

    builder.portfolio!.splice(idx, 1);
    await builder.save();

    return { message: 'Portfolio item deleted successfully' };
  }

  static calculateBuilderProfileCompletion(builder: any): {
    percentage: number;
    breakdown: Record<string, number>;
    missingFields: string[];
  } {
    let score = 0;
    const missing: string[] = [];

    // Basic Info (Max 40)
    let basic = 0;
    if (builder.name) basic += 10; else missing.push('Company Name');
    if (builder.description && builder.description.length >= 20) basic += 10; else missing.push('Company Description');
    if (builder.logo) basic += 10; else missing.push('Company Logo');
    if (builder.coverImage) basic += 5; else missing.push('Cover Banner');
    if (builder.establishedYear) basic += 5; else missing.push('Established Year');
    score += basic;

    // Contact & Locality (Max 30)
    let contact = 0;
    if (builder.city) contact += 10; else missing.push('Headquarters City');
    if (builder.contactEmail) contact += 10; else missing.push('Contact Email');
    if (builder.contactPhone) contact += 5; else missing.push('Contact Phone');
    if (builder.website) contact += 5;
    score += contact;

    // Portfolio & Accreditations (Max 30)
    let showcase = 0;
    const portfolioCount = Array.isArray(builder.portfolio) ? builder.portfolio.length : 0;
    if (portfolioCount >= 1) showcase += 20;
    else missing.push('Portfolio Showcase Projects');

    if (Array.isArray(builder.awards) && builder.awards.length > 0) showcase += 5;
    if (Array.isArray(builder.accreditations) && builder.accreditations.length > 0) showcase += 5;
    score += showcase;

    return {
      percentage: Math.min(100, Math.round(score)),
      breakdown: { basicInfo: basic, contact, portfolioAndAwards: showcase },
      missingFields: missing,
    };
  }
}


