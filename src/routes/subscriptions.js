const router = require('express').Router();
const Subscription = require('../models/Subscription');
const { protect } = require('../middleware/auth');

router.get('/my', protect, async (req, res, next) => {
  try {
    const sub = await Subscription.findOne({ user: req.user.id, status: 'active' }).sort('-createdAt');
    res.json({ success: true, data: sub });
  } catch (err) { next(err); }
});

router.get('/history', protect, async (req, res, next) => {
  try {
    const subs = await Subscription.find({ user: req.user.id }).sort('-createdAt');
    res.json({ success: true, data: subs });
  } catch (err) { next(err); }
});

router.put('/:id/cancel', protect, async (req, res, next) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, user: req.user.id });
    if (!sub) return res.status(404).json({ success: false, message: 'Subscription not found' });
    sub.status = 'cancelled';
    sub.autoRenew = false;
    await sub.save();
    res.json({ success: true, data: sub });
  } catch (err) { next(err); }
});

module.exports = router;
