const router = require('express').Router();
const Property = require('../models/Property');
const Lead = require('../models/Lead');
const { protect } = require('../middleware/auth');

router.get('/dashboard', protect, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [totalListings, activeListings, totalViews, totalLeads, leadsByStatus, viewsTrend] = await Promise.all([
      Property.countDocuments({ owner: userId }),
      Property.countDocuments({ owner: userId, status: 'active' }),
      Property.aggregate([{ $match: { owner: require('mongoose').Types.ObjectId.createFromHexString(userId) } }, { $group: { _id: null, total: { $sum: '$views' } } }]),
      Lead.countDocuments({ seller: userId }),
      Lead.aggregate([{ $match: { seller: require('mongoose').Types.ObjectId.createFromHexString(userId) } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Property.aggregate([
        { $match: { owner: require('mongoose').Types.ObjectId.createFromHexString(userId), createdAt: { $gte: thirtyDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, views: { $sum: '$views' } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalListings,
        activeListings,
        totalViews: totalViews[0]?.total || 0,
        totalLeads,
        leadsByStatus,
        viewsTrend,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
