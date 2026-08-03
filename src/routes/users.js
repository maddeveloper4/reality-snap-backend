const router = require('express').Router();
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.get('/profile', protect, async (req, res) => {
  const user = await User.findById(req.user.id).populate('savedProperties');
  res.json({ success: true, data: user });
});

router.put('/preferences', protect, async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, { preferences: req.body }, { new: true });
  res.json({ success: true, data: user });
});

// ---- Saved addresses (location flow, reference screen 26) ----------------
router.get('/addresses', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('savedAddresses');
    res.json({ success: true, data: user?.savedAddresses || [] });
  } catch (err) {
    next(err);
  }
});

router.post('/addresses', protect, async (req, res, next) => {
  try {
    const { label, line1, landmark, locality, city, state, pincode, isDefault, lat, lng } = req.body;
    if (!locality && !line1) {
      return res.status(400).json({
        success: false,
        message: 'An address needs at least a locality or a street line.',
      });
    }

    const user = await User.findById(req.user.id).select('savedAddresses');
    const entry = {
      label: label || 'home',
      line1,
      landmark,
      locality,
      city: city || 'Hyderabad',
      state: state || 'Telangana',
      pincode,
      isDefault: !!isDefault || user.savedAddresses.length === 0,
      // Same trap as Property/Project: only attach `location` when there are
      // real coordinates, or the 2dsphere-style Point default is incomplete.
      ...(Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
        ? { location: { type: 'Point', coordinates: [Number(lng), Number(lat)] } }
        : {}),
    };

    // Only one default at a time.
    if (entry.isDefault) {
      user.savedAddresses.forEach((a) => { a.isDefault = false; });
    }
    user.savedAddresses.push(entry);
    await user.save();

    res.status(201).json({ success: true, data: user.savedAddresses.at(-1) });
  } catch (err) {
    next(err);
  }
});

router.delete('/addresses/:id', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('savedAddresses');
    const entry = user.savedAddresses.id(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }
    entry.deleteOne();
    await user.save();
    res.json({ success: true, message: 'Address removed' });
  } catch (err) {
    next(err);
  }
});

router.get('/search-history', protect, async (req, res) => {
  res.json({ success: true, data: req.user.searchHistory?.slice(-20) || [] });
});

router.delete('/search-history', protect, async (req, res) => {
  req.user.searchHistory = [];
  await req.user.save();
  res.json({ success: true, message: 'Search history cleared' });
});

module.exports = router;
