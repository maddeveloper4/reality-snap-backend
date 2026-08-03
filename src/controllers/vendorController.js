const Vendor = require('../models/Vendor');
const Lead = require('../models/Lead');
const APIFeatures = require('../utils/apiFeatures');
const { paginationResult, generateSlug } = require('../utils/helpers');

exports.getVendors = async (req, res, next) => {
  try {
    const query = { status: 'active' };
    if (req.query.category) query.category = req.query.category;
    if (req.query.city) query['address.city'] = new RegExp(req.query.city, 'i');
    if (req.query.minRating) query.rating = { $gte: Number(req.query.minRating) };
    if (req.query.available === 'true') query.availability = true;
    if (req.query.minPrice || req.query.maxPrice) {
      query['pricing.startingPrice'] = {};
      if (req.query.minPrice) query['pricing.startingPrice'].$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) query['pricing.startingPrice'].$lte = Number(req.query.maxPrice);
    }

    const features = new APIFeatures(Vendor.find(query), req.query)
      .search(['companyName', 'description'])
      .sort()
      .paginate();

    const [vendors, total] = await Promise.all([
      features.query.populate('user', 'name avatar'),
      Vendor.countDocuments(query),
    ]);

    res.json({ success: true, data: vendors, pagination: paginationResult(total, features.page, features.limit) });
  } catch (err) {
    next(err);
  }
};

exports.getVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findOne({ $or: [{ _id: req.params.id }, { slug: req.params.id }] })
      .populate('user', 'name avatar email phone');
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    vendor.views += 1;
    await vendor.save();
    res.json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

exports.createVendor = async (req, res, next) => {
  try {
    req.body.user = req.user.id;
    req.body.slug = generateSlug(req.body.companyName) + '-' + Date.now();
    const vendor = await Vendor.create(req.body);
    res.status(201).json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

exports.updateVendor = async (req, res, next) => {
  try {
    let vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    if (vendor.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

exports.deleteVendor = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    if (vendor.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await vendor.deleteOne();
    res.json({ success: true, message: 'Vendor deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getVendorsByCategory = async (req, res, next) => {
  try {
    const vendors = await Vendor.find({ category: req.params.category, status: 'active' })
      .sort('-rating')
      .populate('user', 'name avatar');
    res.json({ success: true, data: vendors });
  } catch (err) {
    next(err);
  }
};

exports.getVendorCategories = async (req, res) => {
  const categories = [
    { id: 'property_management', name: 'Property Management', icon: 'building' },
    { id: 'interiors', name: 'Interiors', icon: 'palette' },
    { id: 'home_vastu', name: 'Home Vastu', icon: 'compass' },
    { id: 'furniture', name: 'Furniture', icon: 'armchair' },
    { id: 'electrical', name: 'Electrical', icon: 'zap' },
    { id: 'decor', name: 'Decor', icon: 'flower' },
    { id: 'flooring_tiles', name: 'Flooring & Tiles', icon: 'grid' },
  ];
  res.json({ success: true, data: categories });
};

exports.getMyVendorProfile = async (req, res, next) => {
  try {
    const vendor = await Vendor.findOne({ user: req.user.id });
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor profile not found' });
    res.json({ success: true, data: vendor });
  } catch (err) {
    next(err);
  }
};

exports.getMyVendorListings = async (req, res, next) => {
  try {
    const vendors = await Vendor.find({ user: req.user.id }).sort('-createdAt');
    res.json({ success: true, count: vendors.length, data: vendors });
  } catch (err) {
    next(err);
  }
};

exports.requestQuote = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found' });
    // Previously this only bumped counters — the enquirer's name, contact and
    // message were discarded, so the vendor was told "sent" but had no way to
    // reach anyone. Persist it as a Lead so it reaches their inbox.
    const lead = await Lead.create({
      buyer: req.user.id,
      seller: vendor.user,
      vendor: vendor._id,
      type: 'quote_request',
      message: req.body.message || req.body.requirements || '',
      contact: {
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone || req.body.mobile,
      },
      budget: req.body.budget,
      timeline: req.body.timeline,
    });

    vendor.inquiries += 1;
    vendor.leadsUsedThisMonth += 1;
    await vendor.save();

    res.status(201).json({
      success: true,
      message: 'Quote request sent successfully',
      data: { _id: lead._id },
    });
  } catch (err) {
    next(err);
  }
};
