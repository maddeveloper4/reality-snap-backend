const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
    auction: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction' },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      required: true,
      enum: ['property_inquiry', 'project_inquiry', 'vendor_inquiry', 'auction_inquiry', 'site_visit', 'callback', 'quote_request'],
    },
    message: String,
    // Reference screen 9 collects contact details explicitly — they may differ
    // from the account's, so store what was actually entered rather than
    // assuming the buyer's profile.
    contact: {
      name: String,
      email: String,
      phone: String,
    },
    budget: String,
    timeline: String,
    contactMethod: {
      type: String,
      enum: ['phone', 'whatsapp', 'in_app', 'email'],
    },
    status: {
      type: String,
      enum: ['new', 'contacted', 'interested', 'not_interested', 'closed', 'spam'],
      default: 'new',
    },
    notes: [{ text: String, addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, addedAt: { type: Date, default: Date.now } }],
    preferredDate: Date,
    preferredTime: String,
    source: { type: String, enum: ['web', 'mobile', 'whatsapp', 'direct'], default: 'web' },
  },
  { timestamps: true }
);

leadSchema.index({ seller: 1, status: 1 });
leadSchema.index({ buyer: 1 });
leadSchema.index({ property: 1 });
leadSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Lead', leadSchema);
