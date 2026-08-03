const Property = require('../models/Property');
const Project = require('../models/Project');
const Builder = require('../models/Builder');
const Vendor = require('../models/Vendor');
const { esClient } = require('../config/elasticsearch');

exports.globalSearch = async (req, res, next) => {
  try {
    const { q, type } = req.query;
    if (!q) return res.status(400).json({ success: false, message: 'Search query required' });

    const regex = new RegExp(q, 'i');
    const results = {};

    if (!type || type === 'properties') {
      results.properties = await Property.find({
        status: 'active',
        $or: [{ title: regex }, { description: regex }, { 'address.locality': regex }, { 'address.city': regex }],
      })
        .select('title price size address images propertyType listingType')
        .limit(10);
    }
    if (!type || type === 'projects') {
      results.projects = await Project.find({
        approvalStatus: 'approved',
        $or: [{ name: regex }, { description: regex }, { 'address.city': regex }],
      })
        .select('name priceRange address images status')
        .limit(10);
    }
    if (!type || type === 'builders') {
      results.builders = await Builder.find({
        status: 'active',
        $or: [{ companyName: regex }, { description: regex }],
      })
        .select('companyName logo operationalCities rating')
        .limit(10);
    }
    if (!type || type === 'vendors') {
      results.vendors = await Vendor.find({
        status: 'active',
        $or: [{ companyName: regex }, { description: regex }],
      })
        .select('companyName logo category rating address')
        .limit(10);
    }

    res.json({ success: true, data: results });
  } catch (err) {
    next(err);
  }
};

exports.searchProperties = async (req, res, next) => {
  try {
    const { q, lat, lng, radius } = req.query;

    try {
      const searchBody = {
        query: {
          bool: {
            must: q ? [{ multi_match: { query: q, fields: ['title^3', 'description', 'locality^2', 'city^2'] } }] : [{ match_all: {} }],
          },
        },
        size: 20,
      };

      if (lat && lng) {
        searchBody.query.bool.filter = [{
          geo_distance: { distance: `${radius || 5}km`, location: { lat: parseFloat(lat), lon: parseFloat(lng) } },
        }];
      }

      const result = await esClient.search({ index: process.env.ELASTICSEARCH_INDEX_PROPERTIES, body: searchBody });
      const ids = result.hits.hits.map((h) => h._id);
      const properties = await Property.find({ _id: { $in: ids } }).populate('owner', 'name avatar');
      return res.json({ success: true, data: properties, source: 'elasticsearch' });
    } catch (esErr) {
      // Fallback to MongoDB
    }

    const regex = new RegExp(q || '', 'i');
    const query = { status: 'active' };
    if (q) {
      query.$or = [{ title: regex }, { description: regex }, { 'address.locality': regex }, { 'address.city': regex }];
    }
    const properties = await Property.find(query).limit(20).populate('owner', 'name avatar');
    res.json({ success: true, data: properties, source: 'mongodb' });
  } catch (err) {
    next(err);
  }
};

exports.getAutocompleteSuggestions = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ success: true, data: [] });

    const regex = new RegExp(q, 'i');

    const [cities, localities, projects] = await Promise.all([
      Property.distinct('address.city', { 'address.city': regex, status: 'active' }),
      Property.distinct('address.locality', { 'address.locality': regex, status: 'active' }),
      Project.find({ name: regex, approvalStatus: 'approved' }).select('name address.city').limit(5),
    ]);

    const suggestions = [
      ...cities.slice(0, 5).map((c) => ({ type: 'city', value: c })),
      ...localities.slice(0, 5).map((l) => ({ type: 'locality', value: l })),
      ...projects.map((p) => ({ type: 'project', value: p.name, city: p.address?.city })),
    ];

    res.json({ success: true, data: suggestions });
  } catch (err) {
    next(err);
  }
};
