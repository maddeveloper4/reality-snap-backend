const SavedSearch = require('../models/SavedSearch');

exports.getSavedSearches = async (req, res, next) => {
  try {
    const searches = await SavedSearch.find({ user: req.user.id }).sort('-createdAt');
    res.json({ success: true, data: searches });
  } catch (err) {
    next(err);
  }
};

exports.createSavedSearch = async (req, res, next) => {
  try {
    req.body.user = req.user.id;
    const savedSearch = await SavedSearch.create(req.body);
    res.status(201).json({ success: true, data: savedSearch });
  } catch (err) {
    next(err);
  }
};

exports.updateSavedSearch = async (req, res, next) => {
  try {
    const search = await SavedSearch.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true }
    );
    if (!search) return res.status(404).json({ success: false, message: 'Saved search not found' });
    res.json({ success: true, data: search });
  } catch (err) {
    next(err);
  }
};

exports.deleteSavedSearch = async (req, res, next) => {
  try {
    await SavedSearch.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ success: true, message: 'Saved search deleted' });
  } catch (err) {
    next(err);
  }
};
