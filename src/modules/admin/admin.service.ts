import { User } from '../user/user.model';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { Lead } from '../lead/lead.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { Subscription } from '../payment/subscription.model';
import { Transaction } from '../payment/transaction.model';
import { AuditLog, IAuditLogDocument } from './audit-log.model';
import { AdminRole } from './admin-role.model';
import { RoleService } from '../role/role.service';
import { NewsletterSubscription } from '../newsletter/newsletter.model';
import {
  AppError,
  createSafeSearchRegExp,
  sendEmail,
  getPropertyApprovedEmail,
  getPropertyRejectedEmail,
  buildPaginationMeta,
  buildDeterministicSort,
} from '../../utils';
import { Types, Model, FilterQuery } from 'mongoose';

export interface GetAuditLogsParams {
  page?: number;
  limit?: number;
  skip?: number;
  action?: string;
  target?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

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
      { path: 'owner', select: 'name email phone avatar role customId' },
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
        .populate('owner', 'name email phone role customId')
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

  static async verifyProperty(propertyId: string, isVerified: boolean, adminUserId: string, reason?: string) {
    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError('Property not found', 404);
    }

    property.isVerified = isVerified;
    await property.save();

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'VERIFY_PROPERTY',
      details: { propertyId, isVerified, reason },
    });

    // Notify property owner via branded email
    if (property.owner) {
      User.findById(property.owner).then((owner) => {
        if (owner && owner.email) {
          const emailData = isVerified
            ? getPropertyApprovedEmail({
                ownerName: owner.name,
                propertyTitle: property.title,
                propertyId: property._id.toString(),
                price: property.price,
              })
            : getPropertyRejectedEmail({
                ownerName: owner.name,
                propertyTitle: property.title,
                propertyId: property._id.toString(),
                reason: reason || 'Listing details require further verification.',
              });

          sendEmail({
            to: owner.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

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
    const normalizedType = entityType ? entityType.toLowerCase().trim() : '';

    switch (normalizedType) {
      case 'users':
      case 'user':
        return User.find().select('-password').lean();
      case 'properties':
      case 'property':
        return Property.find().lean();
      case 'leads':
      case 'lead':
        return Lead.find().lean();
      case 'newsletter_subscribers':
      case 'newsletter_subscriber':
      case 'newsletters':
      case 'newsletter':
      case 'subscribers':
        return NewsletterSubscription.find().lean();
      case 'subscriptions':
      case 'subscription':
        return Subscription.find().lean();
      case 'payments':
      case 'payment':
      case 'transactions':
      case 'transaction':
        return Transaction.find().lean();
      case 'audit_logs':
      case 'audit_log':
      case 'auditlogs':
        return AuditLog.find().populate('user', 'name email role').lean();
      case 'projects':
      case 'project':
        return Project.find().lean();
      case 'builders':
      case 'builder':
        return Builder.find().lean();
      case 'vendors':
      case 'vendor':
        return Vendor.find().lean();
      default:
        throw new AppError('Unsupported export entity type', 400);
    }
  }

  static async getAuditLogs(
    paramsOrPage: GetAuditLogsParams | number = 1,
    legacyLimit: number = 20
  ) {
    let page = 1;
    let limit = 20;
    let skip = 0;
    let action: string | undefined;
    let target: string | undefined;
    let userId: string | undefined;
    let startDate: string | undefined;
    let endDate: string | undefined;
    let search: string | undefined;

    if (typeof paramsOrPage === 'number') {
      page = Math.max(1, paramsOrPage);
      limit = Math.max(1, Math.min(100, legacyLimit));
      skip = (page - 1) * limit;
    } else if (paramsOrPage && typeof paramsOrPage === 'object') {
      page = paramsOrPage.page ? Math.max(1, paramsOrPage.page) : 1;
      limit = paramsOrPage.limit ? Math.max(1, Math.min(100, paramsOrPage.limit)) : 20;
      skip = paramsOrPage.skip !== undefined ? paramsOrPage.skip : (page - 1) * limit;
      action = paramsOrPage.action;
      target = paramsOrPage.target;
      userId = paramsOrPage.userId;
      startDate = paramsOrPage.startDate;
      endDate = paramsOrPage.endDate;
      search = paramsOrPage.search;
    }

    const andConditions: FilterQuery<IAuditLogDocument>[] = [];

    // 1. Filter by action category or exact/safe regex pattern
    if (action && action.trim() !== '') {
      const trimmedAction = action.trim();
      const lowerAction = trimmedAction.toLowerCase();
      if (lowerAction === 'moderate') {
        andConditions.push({ action: { $regex: /(verify|moderate|approve|reject)/i } });
      } else if (lowerAction === 'create') {
        andConditions.push({ action: { $regex: /create/i } });
      } else if (lowerAction === 'update') {
        andConditions.push({ action: { $regex: /(update|assign)/i } });
      } else if (lowerAction === 'delete') {
        andConditions.push({ action: { $regex: /(delete|remove)/i } });
      } else {
        andConditions.push({ action: createSafeSearchRegExp(trimmedAction) });
      }
    }

    // 2. Filter by target entity / ID
    if (target && target.trim() !== '') {
      const trimmedTarget = target.trim();
      const targetRegex = createSafeSearchRegExp(trimmedTarget);
      const targetOr: FilterQuery<IAuditLogDocument>[] = [
        { 'details.entityType': targetRegex },
        { 'details.name': targetRegex },
        { 'details.slug': targetRegex },
      ];

      if (Types.ObjectId.isValid(trimmedTarget)) {
        const objId = new Types.ObjectId(trimmedTarget);
        targetOr.push(
          { 'details.entityId': trimmedTarget },
          { 'details.roleId': trimmedTarget },
          { 'details.propertyId': trimmedTarget },
          { 'details.userId': trimmedTarget },
          { 'details.targetUserId': trimmedTarget },
          { 'details.entityId': objId },
          { 'details.roleId': objId },
          { 'details.propertyId': objId },
          { 'details.userId': objId },
          { 'details.targetUserId': objId }
        );
      } else {
        targetOr.push(
          { 'details.entityId': targetRegex },
          { 'details.roleId': targetRegex },
          { 'details.propertyId': targetRegex },
          { 'details.userId': targetRegex },
          { 'details.targetUserId': targetRegex }
        );
      }
      andConditions.push({ $or: targetOr });
    }

    // 3. Filter by admin/actor userId
    if (userId && userId.trim() !== '' && Types.ObjectId.isValid(userId.trim())) {
      andConditions.push({ user: new Types.ObjectId(userId.trim()) });
    }

    // 4. Filter by date range
    if (startDate || endDate) {
      const dateQuery: Record<string, Date> = {};
      if (startDate && startDate.trim() !== '') {
        const s = new Date(startDate.trim());
        if (!isNaN(s.getTime())) {
          dateQuery.$gte = s;
        }
      }
      if (endDate && endDate.trim() !== '') {
        const e = new Date(endDate.trim());
        if (!isNaN(e.getTime())) {
          if (endDate.trim().length === 10) {
            e.setUTCHours(23, 59, 59, 999);
          }
          dateQuery.$lte = e;
        }
      }
      if (Object.keys(dateQuery).length > 0) {
        andConditions.push({ createdAt: dateQuery as any });
      }
    }

    // 5. Search keyword
    if (search && search.trim() !== '') {
      const searchRegex = createSafeSearchRegExp(search.trim());
      andConditions.push({
        $or: [
          { action: searchRegex },
          { ipAddress: searchRegex },
          { 'details.name': searchRegex },
          { 'details.slug': searchRegex },
          { 'details.entityType': searchRegex },
        ],
      });
    }

    const query = andConditions.length > 0 ? { $and: andConditions } : {};
    const sort = buildDeterministicSort({ createdAt: -1 });

    const [rawLogs, total] = await Promise.all([
      AuditLog.find(query)
        .populate('user', 'name email role')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(query),
    ]);

    const meta = buildPaginationMeta(page, limit, total);

    const logs = rawLogs.map((log: any) => {
      const details = log.details || {};
      const targetModel =
        log.targetModel ||
        log.targetType ||
        (details.entityType
          ? details.entityType.charAt(0).toUpperCase() + details.entityType.slice(1)
          : undefined) ||
        (details.roleId ? 'Role' : undefined) ||
        (details.propertyId ? 'Property' : undefined) ||
        (details.userId || details.targetUserId ? 'User' : undefined) ||
        'System';

      const targetId =
        log.targetId ||
        details.entityId ||
        details.roleId ||
        details.propertyId ||
        details.targetUserId ||
        details.userId ||
        '';

      return {
        ...log,
        admin: log.admin || log.user,
        targetModel,
        targetId: String(targetId || ''),
      };
    });

    return {
      logs,
      meta,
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

  // --- Granular Admin Role & Permission Matrix Management ---

  static async listRoles() {
    const result = await RoleService.listRoles({ page: 1, limit: 100 });
    return result.roles;
  }

  static async getRoleById(roleId: string) {
    return RoleService.getRoleById(roleId);
  }

  static async createRole(data: { name: string; description?: string; permissions?: any }, adminUserId: string) {
    let perms: string[] = [];
    if (Array.isArray(data.permissions)) {
      perms = data.permissions;
    } else if (data.permissions && typeof data.permissions === 'object') {
      for (const [mod, acts] of Object.entries(data.permissions)) {
        for (const [act, val] of Object.entries(acts as any)) {
          if (val) perms.push(`${mod}:${act}`);
        }
      }
    }
    return RoleService.createRole({ name: data.name, description: data.description, permissions: perms }, adminUserId);
  }

  static async updateRole(
    roleId: string,
    data: { name?: string; description?: string; permissions?: any },
    adminUserId: string
  ) {
    let perms: string[] | undefined = undefined;
    if (Array.isArray(data.permissions)) {
      perms = data.permissions;
    } else if (data.permissions && typeof data.permissions === 'object') {
      perms = [];
      for (const [mod, acts] of Object.entries(data.permissions)) {
        for (const [act, val] of Object.entries(acts as any)) {
          if (val) perms.push(`${mod}:${act}`);
        }
      }
    }
    return RoleService.updateRole(
      roleId,
      { name: data.name, description: data.description, permissions: perms },
      adminUserId
    );
  }

  static async deleteRole(roleId: string, adminUserId: string) {
    return RoleService.deleteRole(roleId, adminUserId);
  }

  static async assignRoleToUser(targetUserId: string, roleId: string, adminUserId: string) {
    return RoleService.assignRoleToUser(targetUserId, roleId, adminUserId);
  }
}
