const User = require('../models/User');
const Property = require('../models/Property');
const Vendor = require('../models/Vendor');
const Project = require('../models/Project');
const Builder = require('../models/Builder');
const Magazine = require('../models/Magazine');
const Auction = require('../models/Auction');
const Lead = require('../models/Lead');
const Subscription = require('../models/Subscription');
const AuditLog = require('../models/AuditLog');
const { paginationResult } = require('../utils/helpers');

const logAction = async (userId, action, resource, resourceId, details, req) => {
  await AuditLog.create({ user: userId, action, resource, resourceId, details, ip: req.ip, userAgent: req.headers['user-agent'] });
};

exports.getDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));

    const [
      totalUsers, totalProperties, activeListings, totalVendors, totalBuilders,
      totalProjects, totalAuctions, monthlyLeads, dailyActiveUsers,
      activeSubscriptions, monthlyRevenue,
    ] = await Promise.all([
      User.countDocuments(),
      Property.countDocuments(),
      Property.countDocuments({ status: 'active' }),
      Vendor.countDocuments({ status: 'active' }),
      Builder.countDocuments({ status: 'active' }),
      Project.countDocuments({ approvalStatus: 'approved' }),
      Auction.countDocuments({ status: { $in: ['upcoming', 'active'] } }),
      Lead.countDocuments({ createdAt: { $gte: startOfMonth } }),
      User.countDocuments({ lastLogin: { $gte: startOfDay } }),
      Subscription.countDocuments({ status: 'active' }),
      Subscription.aggregate([
        { $match: { status: 'active', createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$price' } } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers, totalProperties, activeListings, totalVendors, totalBuilders,
        totalProjects, totalAuctions, monthlyLeads, dailyActiveUsers,
        activeSubscriptions, monthlyRevenue: monthlyRevenue[0]?.total || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.role) query.role = req.query.role;
    if (req.query.isActive) query.isActive = req.query.isActive === 'true';
    if (req.query.search) {
      query.$or = [
        { name: new RegExp(req.query.search, 'i') },
        { email: new RegExp(req.query.search, 'i') },
      ];
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(query).sort('-createdAt').skip(skip).limit(limit),
      User.countDocuments(query),
    ]);

    res.json({ success: true, data: users, pagination: paginationResult(total, page, limit) });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await logAction(req.user.id, 'update_user', 'User', user._id, req.body, req);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    await logAction(req.user.id, user.isActive ? 'activate_user' : 'suspend_user', 'User', user._id, {}, req);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await logAction(req.user.id, 'delete_user', 'User', req.params.id, {}, req);
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getModerationQueue = async (req, res, next) => {
  try {
    const properties = await Property.find({ status: 'pending' })
      .sort('createdAt')
      .populate('owner', 'name email phone');
    res.json({ success: true, data: properties, count: properties.length });
  } catch (err) {
    next(err);
  }
};

exports.moderateProperty = async (req, res, next) => {
  try {
    const { action, reason } = req.body;
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    if (action === 'approve') {
      property.status = 'active';
      property.expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    } else if (action === 'reject') {
      property.status = 'rejected';
      property.rejectionReason = reason;
    } else if (action === 'revision') {
      property.status = 'draft';
      property.rejectionReason = reason;
    }
    await property.save();
    await logAction(req.user.id, `${action}_property`, 'Property', property._id, { reason }, req);
    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
};

exports.toggleVerifiedBadge = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    property.isVerified = !property.isVerified;
    await property.save();
    await logAction(req.user.id, 'toggle_verified', 'Property', property._id, { isVerified: property.isVerified }, req);
    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
};

exports.bulkApprove = async (req, res, next) => {
  try {
    const { propertyIds } = req.body;
    await Property.updateMany(
      { _id: { $in: propertyIds } },
      { status: 'active', expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) }
    );
    await logAction(req.user.id, 'bulk_approve', 'Property', null, { count: propertyIds.length }, req);
    res.json({ success: true, message: `${propertyIds.length} properties approved` });
  } catch (err) {
    next(err);
  }
};

exports.getRevenue = async (req, res, next) => {
  try {
    const { period = 'monthly', startDate, endDate } = req.query;
    const match = { status: 'active' };
    if (startDate) match.createdAt = { $gte: new Date(startDate) };
    if (endDate) match.createdAt = { ...match.createdAt, $lte: new Date(endDate) };

    const groupBy = period === 'daily' ? { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
      : period === 'weekly' ? { $dateToString: { format: '%Y-W%V', date: '$createdAt' } }
      : { $dateToString: { format: '%Y-%m', date: '$createdAt' } };

    const revenue = await Subscription.aggregate([
      { $match: match },
      { $group: { _id: groupBy, revenue: { $sum: '$price' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, data: revenue });
  } catch (err) {
    next(err);
  }
};

exports.getSubscriptions = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.plan) query.plan = req.query.plan;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [subscriptions, total] = await Promise.all([
      Subscription.find(query).populate('user', 'name email role').sort('-createdAt').skip(skip).limit(limit),
      Subscription.countDocuments(query),
    ]);

    res.json({ success: true, data: subscriptions, pagination: paginationResult(total, page, limit) });
  } catch (err) {
    next(err);
  }
};

exports.getPlatformAnalytics = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [searchTrends, topLocalities, leadFunnel, userGrowth] = await Promise.all([
      Property.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$propertyType', count: { $sum: 1 }, avgPrice: { $avg: '$price' } } },
      ]),
      Property.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$address.city', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Lead.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({ success: true, data: { searchTrends, topLocalities, leadFunnel, userGrowth } });
  } catch (err) {
    next(err);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find().populate('user', 'name email role').sort('-createdAt').skip(skip).limit(limit),
      AuditLog.countDocuments(),
    ]);

    res.json({ success: true, data: logs, pagination: paginationResult(total, page, limit) });
  } catch (err) {
    next(err);
  }
};

exports.manageHomepageBanners = async (req, res, next) => {
  try {
    res.json({ success: true, data: req.body, message: 'Banners updated' });
  } catch (err) {
    next(err);
  }
};

exports.manageSEO = async (req, res, next) => {
  try {
    res.json({ success: true, data: req.body, message: 'SEO metadata updated' });
  } catch (err) {
    next(err);
  }
};

exports.exportData = async (req, res, next) => {
  try {
    const { type, format = 'csv' } = req.query;
    let data;

    switch (type) {
      case 'users': data = await User.find().lean(); break;
      case 'properties': data = await Property.find().lean(); break;
      case 'leads': data = await Lead.find().populate('buyer seller', 'name email').lean(); break;
      case 'subscriptions': data = await Subscription.find().populate('user', 'name email').lean(); break;
      default: return res.status(400).json({ success: false, message: 'Invalid export type' });
    }

    res.json({ success: true, data, count: data.length, format });
  } catch (err) {
    next(err);
  }
};
