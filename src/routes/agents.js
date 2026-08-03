const router = require('express').Router();
const User = require('../models/User');
const Property = require('../models/Property');
const Lead = require('../models/Lead');
const { protect, authorize } = require('../middleware/auth');

router.get('/', async (req, res, next) => {
  try {
    const query = { role: { $in: ['agent', 'owner'] }, isActive: true };
    if (req.query.city) query['preferences.city'] = new RegExp(req.query.city, 'i');
    if (req.query.search) query.name = new RegExp(req.query.search, 'i');
    const agents = await User.find(query).select('name avatar phone email role createdAt');
    res.json({ success: true, data: agents });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const agent = await User.findById(req.params.id).select('name avatar phone email role createdAt');
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found' });
    const listings = await Property.find({ owner: req.params.id, status: 'active' }).limit(20);
    res.json({ success: true, data: { agent, listings } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/stats', protect, async (req, res, next) => {
  try {
    const [totalListings, activeListings, totalLeads, recentLeads] = await Promise.all([
      Property.countDocuments({ owner: req.params.id }),
      Property.countDocuments({ owner: req.params.id, status: 'active' }),
      Lead.countDocuments({ seller: req.params.id }),
      Lead.countDocuments({ seller: req.params.id, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }),
    ]);
    res.json({ success: true, data: { totalListings, activeListings, totalLeads, recentLeads } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
