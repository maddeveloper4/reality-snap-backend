const Review = require('../models/Review');
const Vendor = require('../models/Vendor');
const Builder = require('../models/Builder');
const { paginationResult } = require('../utils/helpers');

exports.getReviews = async (req, res, next) => {
  try {
    const query = { status: 'approved' };
    if (req.query.targetType) query.targetType = req.query.targetType;
    if (req.query.targetId) query[req.query.targetType] = req.query.targetId;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find(query).populate('reviewer', 'name avatar').sort('-createdAt').skip(skip).limit(limit),
      Review.countDocuments(query),
    ]);

    res.json({ success: true, data: reviews, pagination: paginationResult(total, page, limit) });
  } catch (err) {
    next(err);
  }
};

exports.createReview = async (req, res, next) => {
  try {
    req.body.reviewer = req.user.id;
    const review = await Review.create(req.body);

    const updateRating = async (Model, id) => {
      const stats = await Review.aggregate([
        { $match: { [req.body.targetType]: id, status: 'approved' } },
        { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (stats.length) {
        await Model.findByIdAndUpdate(id, { rating: Math.round(stats[0].avgRating * 10) / 10, totalReviews: stats[0].count });
      }
    };

    if (req.body.targetType === 'vendor' && req.body.vendor) await updateRating(Vendor, req.body.vendor);
    if (req.body.targetType === 'builder' && req.body.builder) await updateRating(Builder, req.body.builder);

    res.status(201).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
};

exports.updateReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    if (review.reviewer.toString() !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const updated = await Review.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    if (review.reviewer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await review.deleteOne();
    res.json({ success: true, message: 'Review deleted' });
  } catch (err) {
    next(err);
  }
};

exports.markHelpful = async (req, res, next) => {
  try {
    await Review.findByIdAndUpdate(req.params.id, { $inc: { helpfulCount: 1 } });
    res.json({ success: true, message: 'Marked as helpful' });
  } catch (err) {
    next(err);
  }
};
