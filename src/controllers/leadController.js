const Lead = require('../models/Lead');
const Property = require('../models/Property');
const { paginationResult } = require('../utils/helpers');
const { sendMultiChannelNotification } = require('../services/notificationService');

exports.createLead = async (req, res, next) => {
  try {
    req.body.buyer = req.user.id;

    // `seller` is required but a client can't know it — and shouldn't be
    // trusted to supply it, since a forged value would route the enquiry to
    // the wrong account. Derive it from the referenced entity instead.
    if (req.body.property) {
      const property = await Property.findById(req.body.property).select('owner');
      if (!property) {
        return res.status(404).json({ success: false, message: 'Property not found' });
      }
      req.body.seller = property.owner;
    }

    if (!req.body.seller) {
      return res.status(400).json({
        success: false,
        message: 'An enquiry must reference a property or name a recipient.',
      });
    }

    const lead = await Lead.create(req.body);

    if (req.body.property) {
      await Property.findByIdAndUpdate(req.body.property, { $inc: { inquiries: 1, contactRequests: 1 } });
    }

    try {
      await sendMultiChannelNotification(
        req.body.seller,
        { title: 'New Lead Received', message: `You have a new ${req.body.type} inquiry`, type: 'lead_received', data: { leadId: lead._id } },
        req.io
      );
    } catch (e) {}

    res.status(201).json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
};

exports.getMyLeads = async (req, res, next) => {
  try {
    // Seller-side by default (agents reading their inbound leads). `?as=buyer`
    // returns the caller's own enquiries instead — the "Contacted Properties"
    // view had no endpoint to call, because this only ever matched `seller`.
    const asBuyer = req.query.as === 'buyer';
    const query = asBuyer ? { buyer: req.user.id } : { seller: req.user.id };
    if (req.query.status) query.status = req.query.status;
    if (req.query.type) query.type = req.query.type;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [leads, total] = await Promise.all([
      Lead.find(query)
        .populate(asBuyer ? 'seller' : 'buyer', 'name email phone avatar')
        .populate('property', 'title images address price slug').sort('-createdAt').skip(skip).limit(limit),
      Lead.countDocuments(query),
    ]);

    res.json({ success: true, data: leads, pagination: paginationResult(total, page, limit) });
  } catch (err) {
    next(err);
  }
};

exports.updateLeadStatus = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });
    if (lead.seller.toString() !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    lead.status = req.body.status;
    if (req.body.note) lead.notes.push({ text: req.body.note, addedBy: req.user.id });
    await lead.save();
    res.json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
};

exports.exportLeads = async (req, res, next) => {
  try {
    const leads = await Lead.find({ seller: req.user.id })
      .populate('buyer', 'name email phone')
      .populate('property', 'title address price')
      .lean();

    const csvData = leads.map((l) => ({
      date: l.createdAt,
      buyer: l.buyer?.name,
      email: l.buyer?.email,
      phone: l.buyer?.phone,
      property: l.property?.title,
      type: l.type,
      status: l.status,
      message: l.message,
    }));

    res.json({ success: true, data: csvData });
  } catch (err) {
    next(err);
  }
};
