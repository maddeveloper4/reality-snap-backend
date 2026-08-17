import { User } from '../user/user.model';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { Lead } from '../lead/lead.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { Subscription } from '../payment/subscription.model';
import { Transaction } from '../payment/transaction.model';
import { AuditLog } from './audit-log.model';
import { AppError, createSafeSearchRegExp } from '../../utils';
import { Types, Model } from 'mongoose';

interface EntityConfig {
  model: Model<any>;
  searchFields: string[];
  populate?: any[];
  select?: string;
}

const ENTITY_CONFIGS: Record<string, EntityConfig> = {
  properties: {
    model: Property,
    searchFields: ['title', 'address.city', 'address.locality'],
    populate: [
      { path: 'owner', select: 'name email phone avatar role' },
      { path: 'builder', select: 'name slug logo' },
    ],
  },
  projects: {
    model: Project,
    searchFields: ['name', 'address.city', 'address.locality'],
    populate: [{ path: 'builder', select: 'name slug logo' }],
  },
  builders: {
    model: Builder,
    searchFields: ['name', 'city', 'reraNumber'],
  },
  vendors: {
    model: Vendor,
    searchFields: ['businessName', 'category', 'city'],
    populate: [{ path: 'owner', select: 'name email' }],
  },
  users: {
    model: User,
    searchFields: ['name', 'email', 'phone', 'role'],
    select: '-password',
  },
  leads: {
    model: Lead,
    searchFields: ['name', 'email', 'phone'],
    populate: [
      { path: 'property', select: 'title' },
      { path: 'assignedTo', select: 'name email' },
    ],
  },
};

export class AdminService {
  static async getDashboardStats() {
    const [totalUsers, totalProperties, totalProjects, totalLeads, activeSubscriptions, revenueStats] =
      await Promise.all([
        User.countDocuments(),
        Property.countDocuments({ status: 'available' }),
        Project.countDocuments(),
        Lead.countDocuments(),
        Subscription.countDocuments({ status: 'active' }),
        Transaction.aggregate([
          { $match: { status: 'success' } },
          { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
        ]),
      ]);

    const totalRevenue = revenueStats.length > 0 ? revenueStats[0].totalRevenue : 0;

    return {
      totalUsers,
      totalProperties,
      totalProjects,
      totalLeads,
      activeSubscriptions,
      totalRevenue,
    };
  }

  static async getModerationQueue(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [properties, total] = await Promise.all([
      Property.find({ isVerified: false })
        .populate('owner', 'name email phone role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Property.countDocuments({ isVerified: false }),
    ]);

    return {
      properties,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async verifyProperty(propertyId: string, isVerified: boolean, adminUserId: string) {
    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError('Property not found', 404);
    }

    property.isVerified = isVerified;
    await property.save();

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'VERIFY_PROPERTY',
      details: { propertyId, isVerified },
    });

    return property;
  }

  static async toggleVerifyBadge(userId: string, adminUserId: string) {
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    user.isEmailVerified = !user.isEmailVerified;
    await user.save();

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'TOGGLE_VERIFY_BADGE',
      details: { userId, isVerified: user.isEmailVerified },
    });

    return user;
  }

  static async bulkApproveProperties(propertyIds: string[], adminUserId: string) {
    await Property.updateMany({ _id: { $in: propertyIds } }, { $set: { isVerified: true } });

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'BULK_APPROVE_PROPERTIES',
      details: { propertyIds, count: propertyIds.length },
    });

    return { message: `${propertyIds.length} properties approved successfully` };
  }

  static async getRevenueReport() {
    const revenueByMonth = await Transaction.aggregate([
      { $match: { status: 'success' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    return revenueByMonth;
  }

  static async getExportData(entityType: string) {
    if (entityType === 'users') {
      return User.find().select('-password').lean();
    }
    if (entityType === 'properties') {
      return Property.find().lean();
    }
    if (entityType === 'leads') {
      return Lead.find().lean();
    }
    throw new AppError('Unsupported export entity type', 400);
  }

  static async getAuditLogs(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find()
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      AuditLog.countDocuments(),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      logs,
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  static async listEntities(type: string, query: { page?: number; limit?: number; q?: string }) {
    const config = ENTITY_CONFIGS[type.toLowerCase()];
    if (!config) {
      throw new AppError(`Unsupported entity type: ${type}`, 400);
    }

    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 25, 1), 100);
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (query.q && query.q.trim()) {
      const safeRegex = createSafeSearchRegExp(query.q.trim());
      filter.$or = config.searchFields.map((field) => ({ [field]: safeRegex }));
    }

    let queryBuilder = config.model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);

    if (config.select) {
      queryBuilder = queryBuilder.select(config.select);
    }

    if (config.populate) {
      for (const pop of config.populate) {
        queryBuilder = queryBuilder.populate(pop);
      }
    }

    const [data, total] = await Promise.all([
      queryBuilder.exec(),
      config.model.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        pages: totalPages,
      },
      pagination: {
        page,
        limit,
        total,
        pages: totalPages,
      },
    };
  }

  static async getEntity(type: string, id: string) {
    const config = ENTITY_CONFIGS[type.toLowerCase()];
    if (!config) {
      throw new AppError(`Unsupported entity type: ${type}`, 400);
    }

    let queryBuilder = config.model.findById(id);
    if (config.select) {
      queryBuilder = queryBuilder.select(config.select);
    }
    if (config.populate) {
      for (const pop of config.populate) {
        queryBuilder = queryBuilder.populate(pop);
      }
    }

    const entity = await queryBuilder.exec();
    if (!entity) {
      throw new AppError(`${type.slice(0, -1)} not found`, 404);
    }

    return entity;
  }

  static async updateEntity(type: string, id: string, data: any, adminUserId: string) {
    const config = ENTITY_CONFIGS[type.toLowerCase()];
    if (!config) {
      throw new AppError(`Unsupported entity type: ${type}`, 400);
    }

    const entity = await config.model.findById(id);
    if (!entity) {
      throw new AppError(`${type.slice(0, -1)} not found`, 404);
    }

    Object.assign(entity, data);
    await entity.save();

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: `UPDATE_ENTITY_${type.toUpperCase()}`,
      details: { entityId: id, entityType: type, updates: Object.keys(data) },
    });

    return entity;
  }

  static async deleteEntity(type: string, id: string, adminUserId: string) {
    const config = ENTITY_CONFIGS[type.toLowerCase()];
    if (!config) {
      throw new AppError(`Unsupported entity type: ${type}`, 400);
    }

    const entity = await config.model.findById(id);
    if (!entity) {
      throw new AppError(`${type.slice(0, -1)} not found`, 404);
    }

    await config.model.deleteOne({ _id: id });

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: `DELETE_ENTITY_${type.toUpperCase()}`,
      details: { entityId: id, entityType: type },
    });

    return { message: `${type.slice(0, -1)} deleted successfully` };
  }
}
