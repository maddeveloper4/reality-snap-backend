const mongoose = require('mongoose');

const savedSearchSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    filters: {
      propertyType: String,
      listingType: String,
      city: String,
      locality: String,
      priceMin: Number,
      priceMax: Number,
      sizeMin: Number,
      sizeMax: Number,
      bedrooms: Number,
      furnishing: String,
      possessionStatus: String,
      amenities: [String],
      isVerified: Boolean,
    },
    alertEnabled: { type: Boolean, default: true },
    alertFrequency: { type: String, enum: ['instant', 'daily', 'weekly'], default: 'daily' },
    lastAlertSent: Date,
    matchCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

savedSearchSchema.index({ user: 1 });
savedSearchSchema.index({ alertEnabled: 1, alertFrequency: 1 });

module.exports = mongoose.model('SavedSearch', savedSearchSchema);
