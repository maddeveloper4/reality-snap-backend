const Auction = require('../models/Auction');
const APIFeatures = require('../utils/apiFeatures');
const { paginationResult, generateSlug } = require('../utils/helpers');

exports.getAuctions = async (req, res, next) => {
  try {
    const query = { status: { $in: ['upcoming', 'active'] } };
    if (req.query.propertyType) query.propertyType = req.query.propertyType;
    if (req.query.auctionType) query.auctionType = req.query.auctionType;
    if (req.query.city) query['address.city'] = new RegExp(req.query.city, 'i');
    if (req.query.locality) query['address.locality'] = new RegExp(req.query.locality, 'i');
    if (req.query.minPrice || req.query.maxPrice) {
      query.reservePrice = {};
      if (req.query.minPrice) query.reservePrice.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) query.reservePrice.$lte = Number(req.query.maxPrice);
    }
    if (req.query.fromDate) query.auctionDate = { $gte: new Date(req.query.fromDate) };

    const features = new APIFeatures(Auction.find(query), req.query)
      .search(['title', 'description'])
      .sort()
      .paginate();

    const [auctions, total] = await Promise.all([features.query, Auction.countDocuments(query)]);

    res.json({ success: true, data: auctions, pagination: paginationResult(total, features.page, features.limit) });
  } catch (err) {
    next(err);
  }
};

exports.getAuction = async (req, res, next) => {
  try {
    const auction = await Auction.findOne({ $or: [{ _id: req.params.id }, { slug: req.params.id }] });
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });
    auction.views += 1;
    await auction.save();
    res.json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
};

exports.createAuction = async (req, res, next) => {
  try {
    req.body.createdBy = req.user.id;
    req.body.slug = generateSlug(req.body.title) + '-' + Date.now();
    const auction = await Auction.create(req.body);
    res.status(201).json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
};

exports.updateAuction = async (req, res, next) => {
  try {
    const auction = await Auction.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });
    res.json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
};

exports.deleteAuction = async (req, res, next) => {
  try {
    const auction = await Auction.findByIdAndDelete(req.params.id);
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });
    res.json({ success: true, message: 'Auction deleted' });
  } catch (err) {
    next(err);
  }
};

exports.inquireAuction = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });
    auction.inquiries += 1;
    await auction.save();
    res.json({ success: true, message: 'Inquiry submitted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.getUpcomingAuctions = async (req, res, next) => {
  try {
    const auctions = await Auction.find({
      status: 'upcoming',
      auctionDate: { $gte: new Date() },
    })
      .sort('auctionDate')
      .limit(10);
    res.json({ success: true, data: auctions });
  } catch (err) {
    next(err);
  }
};
