const Magazine = require('../models/Magazine');
const APIFeatures = require('../utils/apiFeatures');
const { paginationResult } = require('../utils/helpers');

exports.getArticles = async (req, res, next) => {
  try {
    const query = { status: 'published' };
    if (req.query.category) query.category = req.query.category;
    if (req.query.tag) query.tags = { $in: [req.query.tag] };

    const features = new APIFeatures(Magazine.find(query), req.query)
      .search(['title', 'content', 'excerpt'])
      .sort()
      .paginate();

    const [articles, total] = await Promise.all([features.query, Magazine.countDocuments(query)]);

    res.json({ success: true, data: articles, pagination: paginationResult(total, features.page, features.limit) });
  } catch (err) {
    next(err);
  }
};

exports.getArticle = async (req, res, next) => {
  try {
    const article = await Magazine.findOne({
      $or: [{ _id: req.params.id }, { slug: req.params.id }],
    }).populate('relatedArticles', 'title slug coverImage excerpt category publishedAt');

    if (!article) return res.status(404).json({ success: false, message: 'Article not found' });
    article.views += 1;
    await article.save();
    res.json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
};

exports.createArticle = async (req, res, next) => {
  try {
    req.body.createdBy = req.user.id;
    if (req.body.status === 'published') req.body.publishedAt = new Date();
    const article = await Magazine.create(req.body);
    res.status(201).json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
};

exports.updateArticle = async (req, res, next) => {
  try {
    if (req.body.status === 'published') {
      const existing = await Magazine.findById(req.params.id);
      if (existing && existing.status !== 'published') req.body.publishedAt = new Date();
    }
    const article = await Magazine.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!article) return res.status(404).json({ success: false, message: 'Article not found' });
    res.json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
};

exports.deleteArticle = async (req, res, next) => {
  try {
    const article = await Magazine.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ success: false, message: 'Article not found' });
    res.json({ success: true, message: 'Article deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getFeaturedArticles = async (req, res, next) => {
  try {
    const articles = await Magazine.find({ status: 'published', isFeatured: true }).sort('-publishedAt').limit(5);
    res.json({ success: true, data: articles });
  } catch (err) {
    next(err);
  }
};

exports.getTrendingArticles = async (req, res, next) => {
  try {
    const articles = await Magazine.find({ status: 'published' }).sort('-views').limit(10);
    res.json({ success: true, data: articles });
  } catch (err) {
    next(err);
  }
};

exports.getCategories = async (req, res) => {
  const categories = [
    { id: 'news', name: 'News' },
    { id: 'market_reports', name: 'Market Reports' },
    { id: 'buyer_guides', name: 'Buyer Guides' },
    { id: 'investment_tips', name: 'Investment Tips' },
    { id: 'area_insights', name: 'Area Insights' },
  ];
  res.json({ success: true, data: categories });
};

exports.shareArticle = async (req, res, next) => {
  try {
    await Magazine.findByIdAndUpdate(req.params.id, { $inc: { shares: 1 } });
    res.json({ success: true, message: 'Share recorded' });
  } catch (err) {
    next(err);
  }
};
