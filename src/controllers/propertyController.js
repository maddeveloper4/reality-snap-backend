const Property = require('../models/Property');
const APIFeatures = require('../utils/apiFeatures');
const { paginationResult } = require('../utils/helpers');

exports.getProperties = async (req, res, next) => {
  try {
    const query = { status: 'active' };

    if (req.query.propertyType) query.propertyType = req.query.propertyType;
    if (req.query.listingType) query.listingType = req.query.listingType;
    if (req.query.city) query['address.city'] = new RegExp(req.query.city, 'i');
    if (req.query.locality) query['address.locality'] = new RegExp(req.query.locality, 'i');
    if (req.query.minPrice || req.query.maxPrice) {
      query.price = {};
      if (req.query.minPrice) query.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) query.price.$lte = Number(req.query.maxPrice);
    }
    if (req.query.minSize || req.query.maxSize) {
      query.size = {};
      if (req.query.minSize) query.size.$gte = Number(req.query.minSize);
      if (req.query.maxSize) query.size.$lte = Number(req.query.maxSize);
    }
    if (req.query.bedrooms) query.bedrooms = Number(req.query.bedrooms);
    if (req.query.furnishing) query.furnishing = req.query.furnishing;
    if (req.query.possessionStatus) query.possessionStatus = req.query.possessionStatus;
    if (req.query.facing) query.facing = req.query.facing;
    if (req.query.isVerified === 'true') query.isVerified = true;
    if (req.query.amenities) query.amenities = { $all: req.query.amenities.split(',') };
    if (req.query.age) query.age = req.query.age;
    if (req.query.floor) query.floor = Number(req.query.floor);

    const features = new APIFeatures(Property.find(query), req.query)
      .search(['title', 'description', 'address.locality', 'address.city'])
      .sort()
      .limitFields()
      .paginate();

    // Count against the SAME filter the query ends up with — `features.search()`
    // adds an $or regex that `query` alone doesn't carry, so counting the raw
    // filter reported every document and made "N results" and page counts wrong
    // for any search. getFilter() returns conditions only (not skip/limit).
    const [properties, total] = await Promise.all([
      features.query.populate('owner', 'name avatar phone'),
      Property.countDocuments(features.query.getFilter()),
    ]);

    res.json({
      success: true,
      data: properties,
      pagination: paginationResult(total, features.page, features.limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.getProperty = async (req, res, next) => {
  try {
    const property = await Property.findOne({
      $or: [{ _id: req.params.id }, { slug: req.params.id }],
    })
      .populate('owner', 'name avatar phone email')
      .populate('agent', 'name avatar phone email')
      .populate('comparable', 'title price size address images pricePerSqFt aiScore');

    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    property.views += 1;
    property.uniqueVisitors += 1;
    await property.save();

    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
};

exports.createProperty = async (req, res, next) => {
  try {
    req.body.owner = req.user.id;
    if (req.body.location && req.body.location.coordinates) {
      req.body.location = { type: 'Point', coordinates: req.body.location.coordinates };
    }
    req.body.priceHistory = [{ price: req.body.price, date: new Date() }];

    const property = await Property.create(req.body);
    res.status(201).json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
};

exports.updateProperty = async (req, res, next) => {
  try {
    let property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    if (property.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (req.body.price && req.body.price !== property.price) {
      if (!req.body.priceHistory) req.body.priceHistory = property.priceHistory || [];
      req.body.priceHistory.push({ price: req.body.price, date: new Date() });
    }

    property = await Property.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
};

exports.deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    if (property.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await property.deleteOne();
    res.json({ success: true, message: 'Property deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getNearbyProperties = async (req, res, next) => {
  try {
    const { lat, lng, radius = 5000, limit = 20 } = req.query;
    const properties = await Property.find({
      status: 'active',
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(radius),
        },
      },
    })
      .limit(parseInt(limit))
      .populate('owner', 'name avatar');

    res.json({ success: true, data: properties, count: properties.length });
  } catch (err) {
    next(err);
  }
};

exports.getMapProperties = async (req, res, next) => {
  try {
    const { swLat, swLng, neLat, neLng, propertyType, listingType, minPrice, maxPrice } = req.query;
    const query = {
      status: 'active',
      location: {
        $geoWithin: {
          $box: [
            [parseFloat(swLng), parseFloat(swLat)],
            [parseFloat(neLng), parseFloat(neLat)],
          ],
        },
      },
    };
    if (propertyType) query.propertyType = propertyType;
    if (listingType) query.listingType = listingType;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const properties = await Property.find(query)
      .select('title price size bedrooms address location images listingType propertyType aiScore.overall isVerified')
      .limit(500);

    res.json({ success: true, data: properties, count: properties.length });
  } catch (err) {
    next(err);
  }
};

exports.saveProperty = async (req, res, next) => {
  try {
    const user = req.user;
    const propertyId = req.params.id;
    const index = user.savedProperties.indexOf(propertyId);
    if (index > -1) {
      user.savedProperties.splice(index, 1);
      await Property.findByIdAndUpdate(propertyId, { $inc: { saves: -1 } });
    } else {
      user.savedProperties.push(propertyId);
      await Property.findByIdAndUpdate(propertyId, { $inc: { saves: 1 } });
    }
    await user.save();
    res.json({ success: true, saved: index === -1, savedProperties: user.savedProperties });
  } catch (err) {
    next(err);
  }
};

exports.getSavedProperties = async (req, res, next) => {
  try {
    const user = await req.user.populate('savedProperties');
    res.json({ success: true, data: user.savedProperties });
  } catch (err) {
    next(err);
  }
};

exports.compareProperties = async (req, res, next) => {
  try {
    const { ids } = req.query;
    if (!ids) return res.status(400).json({ success: false, message: 'Property IDs required' });
    const propertyIds = ids.split(',').slice(0, 3);
    const properties = await Property.find({ _id: { $in: propertyIds } })
      .populate('owner', 'name avatar');
    res.json({ success: true, data: properties });
  } catch (err) {
    next(err);
  }
};

exports.getMyListings = async (req, res, next) => {
  try {
    const features = new APIFeatures(Property.find({ owner: req.user.id }), req.query).sort().paginate();
    const [properties, total] = await Promise.all([
      features.query,
      Property.countDocuments({ owner: req.user.id }),
    ]);
    res.json({ success: true, data: properties, pagination: paginationResult(total, features.page, features.limit) });
  } catch (err) {
    next(err);
  }
};

exports.getListingAnalytics = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    if (property.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    res.json({
      success: true,
      data: {
        views: property.views,
        uniqueVisitors: property.uniqueVisitors,
        inquiries: property.inquiries,
        contactRequests: property.contactRequests,
        saves: property.saves,
        listingTier: property.listingTier,
        expiresAt: property.expiresAt,
        status: property.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateListingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    if (property.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    property.status = status;
    await property.save();
    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
};

exports.upgradeListing = async (req, res, next) => {
  try {
    const { tier } = req.body;
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    if (property.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    property.listingTier = tier;
    await property.save();
    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
};

exports.reportProperty = async (req, res, next) => {
  try {
    const { reason, details } = req.body;
    res.json({ success: true, message: 'Report submitted. Our team will review it shortly.' });
  } catch (err) {
    next(err);
  }
};

exports.getFeaturedProperties = async (req, res, next) => {
  try {
    const properties = await Property.find({ status: 'active', listingTier: { $in: ['featured', 'premium'] } })
      .sort('-createdAt')
      .limit(12)
      .populate('owner', 'name avatar');
    res.json({ success: true, data: properties });
  } catch (err) {
    next(err);
  }
};

exports.getLocalityStats = async (req, res, next) => {
  try {
    const { city, locality } = req.query;
    const stats = await Property.getLocalityStats(city, locality);
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
};
