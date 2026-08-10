import { Vendor } from './vendor.model';
import { CreateVendorInput, UpdateVendorInput, VendorQueryInput } from './vendor.validator';
import { AppError, createSafeSearchRegExp } from '../../utils';
import { Types } from 'mongoose';

export class VendorService {
  private static generateSlug(name: string): string {
    const cleanName = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${cleanName}-${randomSuffix}`;
  }

  static async createVendor(userId: string, input: CreateVendorInput) {
    const slug = this.generateSlug(input.name);

    const vendor = await Vendor.create({
      ...input,
      slug,
      owner: new Types.ObjectId(userId),
    });

    return vendor;
  }

  static async getVendors(query: VendorQueryInput) {
    const filter: Record<string, any> = {};

    if (query.category) {
      filter.category = query.category;
    }

    if (query.city) {
      filter.city = createSafeSearchRegExp(query.city);
    }

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      filter.$or = [{ name: safeRegex }, { city: safeRegex }, { description: safeRegex }];
    }

    const skip = (query.page - 1) * query.limit;

    const [vendors, total] = await Promise.all([
      Vendor.find(filter).sort({ rating: -1, createdAt: -1 }).skip(skip).limit(query.limit),
      Vendor.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      vendors,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async getVendorById(id: string) {
    const vendor = await Vendor.findById(id);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }
    return vendor;
  }

  static async updateVendor(id: string, userId: string, userRole: string, input: UpdateVendorInput) {
    const vendor = await Vendor.findById(id);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    if (vendor.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to update this vendor profile', 403);
    }

    Object.assign(vendor, input);
    await vendor.save();

    return vendor;
  }
}
