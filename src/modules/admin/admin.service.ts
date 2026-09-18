import { User } from '../user/user.model';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { Lead } from '../lead/lead.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { Subscription } from '../payment/subscription.model';
import { Transaction } from '../payment/transaction.model';
import { AuditLog } from './audit-log.model';
import { AdminRole } from './admin-role.model';
import { NewsletterSubscription } from '../newsletter/newsletter.model';
import { AppError, createSafeSearchRegExp, sendEmail, getPropertyApprovedEmail, getPropertyRejectedEmail } from '../../utils';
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

  // --- Granular Admin Role & Permission Matrix Management ---

  static async listRoles() {
    return AdminRole.find().sort({ createdAt: -1 }).lean();
  }

  static async getRoleById(roleId: string) {
    const role = await AdminRole.findById(roleId).lean();
    if (!role) {
      throw new AppError('Admin role not found', 404);
    }
    return role;
  }

  static async createRole(data: { name: string; description?: string; permissions?: any }, adminUserId: string) {
    const slug = data.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
    const existing = await AdminRole.findOne({ slug });
    if (existing) {
      throw new AppError(`Admin role with slug '${slug}' already exists`, 409);
    }

    const role = await AdminRole.create({
      name: data.name.trim(),
      slug,
      description: data.description,
      permissions: data.permissions || {},
      isSystem: false,
      createdBy: new Types.ObjectId(adminUserId),
    });

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'CREATE_ADMIN_ROLE',
      details: { roleId: role._id, roleName: role.name, slug },
    });

    return role;
  }

  static async updateRole(
    roleId: string,
    data: { name?: string; description?: string; permissions?: any },
    adminUserId: string
  ) {
    const role = await AdminRole.findById(roleId);
    if (!role) {
      throw new AppError('Admin role not found', 404);
    }

    if (data.name) {
      role.name = data.name.trim();
      if (!role.isSystem) {
        role.slug = data.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
      }
    }
    if (data.description !== undefined) {
      role.description = data.description;
    }
    if (data.permissions) {
      for (const [domain, perms] of Object.entries(data.permissions)) {
        if (role.permissions && (role.permissions as any)[domain]) {
          (role.permissions as any)[domain] = {
            ...(role.permissions as any)[domain],
            ...(perms as any),
          };
        } else {
          (role.permissions as any)[domain] = perms;
        }
      }
      role.markModified('permissions');
    }

    await role.save();

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'UPDATE_ADMIN_ROLE',
      details: { roleId: role._id, updates: Object.keys(data) },
    });

    return role;
  }

  static async deleteRole(roleId: string, adminUserId: string) {
    const role = await AdminRole.findById(roleId);
    if (!role) {
      throw new AppError('Admin role not found', 404);
    }
    if (role.isSystem) {
      throw new AppError('System admin roles cannot be deleted', 400);
    }

    await AdminRole.deleteOne({ _id: roleId });

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'DELETE_ADMIN_ROLE',
      details: { roleId, roleName: role.name },
    });

    return { message: 'Admin role deleted successfully' };
  }

  static async assignRoleToUser(targetUserId: string, roleId: string, adminUserId: string) {
    const role = await AdminRole.findById(roleId);
    if (!role) {
      throw new AppError('Admin role not found', 404);
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('Target user not found', 404);
    }

    // Elevate user role to admin if regular user
    if (targetUser.role !== 'admin') {
      targetUser.role = 'admin';
    }
    await targetUser.save();

    await AuditLog.create({
      user: new Types.ObjectId(adminUserId),
      action: 'ASSIGN_ADMIN_ROLE',
      details: { targetUserId, roleId, roleName: role.name, userRole: targetUser.role },
    });

    return {
      message: `Assigned role '${role.name}' to user '${targetUser.name}'`,
      user: {
        id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
      },
      assignedRole: {
        id: role._id,
        name: role.name,
        slug: role.slug,
        permissions: role.permissions,
      },
    };
  }
}
