import { User } from '../user/user.model';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { Lead } from '../lead/lead.model';
import { Subscription } from '../payment/subscription.model';
import { Transaction } from '../payment/transaction.model';
import { AuditLog } from './audit-log.model';
import { AppError } from '../../utils';
import { Types } from 'mongoose';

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
}
