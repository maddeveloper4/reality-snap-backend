const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: [
        'inquiry_reply', 'price_drop', 'new_listing', 'saved_search_match',
        'listing_expiry', 'subscription_renewal', 'verification_update',
        'lead_received', 'payment_confirmation', 'system', 'promotion',
      ],
    },
    channel: {
      type: String,
      enum: ['in_app', 'push', 'email', 'sms', 'whatsapp'],
      default: 'in_app',
    },
    data: {
      propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
      projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
      leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
      link: String,
    },
    isRead: { type: Boolean, default: false },
    readAt: Date,
    sentAt: { type: Date, default: Date.now },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
