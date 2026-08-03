const Builder = require('../models/Builder');
const Project = require('../models/Project');
const APIFeatures = require('../utils/apiFeatures');
const { paginationResult, generateSlug } = require('../utils/helpers');

exports.getBuilders = async (req, res, next) => {
  try {
    const query = { status: 'active' };
    if (req.query.city) query.operationalCities = { $in: [new RegExp(req.query.city, 'i')] };
    if (req.query.minYears) query.foundingYear = { $lte: new Date().getFullYear() - Number(req.query.minYears) };
    if (req.query.reraRegistered === 'true') query['reraNumbers.0'] = { $exists: true };

    const features = new APIFeatures(Builder.find(query), req.query)
      .search(['companyName', 'description'])
      .sort()
      .paginate();

    const [builders, total] = await Promise.all([
      features.query.populate('user', 'name avatar'),
      Builder.countDocuments(query),
    ]);

    res.json({ success: true, data: builders, pagination: paginationResult(total, features.page, features.limit) });
  } catch (err) {
    next(err);
  }
};

exports.getBuilder = async (req, res, next) => {
  try {
    const builder = await Builder.findOne({ $or: [{ _id: req.params.id }, { slug: req.params.id }] })
      .populate('user', 'name avatar email phone')
      .populate('ongoingProjects');
    if (!builder) return res.status(404).json({ success: false, message: 'Builder not found' });
    builder.views += 1;
    await builder.save();
    res.json({ success: true, data: builder });
  } catch (err) {
    next(err);
  }
};

exports.createBuilder = async (req, res, next) => {
  try {
    req.body.user = req.user.id;
    req.body.slug = generateSlug(req.body.companyName) + '-' + Date.now();
    const builder = await Builder.create(req.body);
    res.status(201).json({ success: true, data: builder });
  } catch (err) {
    next(err);
  }
};

exports.updateBuilder = async (req, res, next) => {
  try {
    let builder = await Builder.findById(req.params.id);
    if (!builder) return res.status(404).json({ success: false, message: 'Builder not found' });
    if (builder.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    builder = await Builder.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, data: builder });
  } catch (err) {
    next(err);
  }
};

exports.deleteBuilder = async (req, res, next) => {
  try {
    const builder = await Builder.findById(req.params.id);
    if (!builder) return res.status(404).json({ success: false, message: 'Builder not found' });
    if (builder.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await builder.deleteOne();
    res.json({ success: true, message: 'Builder deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getBuilderProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ builder: req.params.id, approvalStatus: 'approved' }).sort('-createdAt');
    res.json({ success: true, data: projects });
  } catch (err) {
    next(err);
  }
};

exports.getMyBuilderProfile = async (req, res, next) => {
  try {
    const builder = await Builder.findOne({ user: req.user.id }).populate('ongoingProjects');
    if (!builder) return res.status(404).json({ success: false, message: 'Builder profile not found' });
    res.json({ success: true, data: builder });
  } catch (err) {
    next(err);
  }
};
