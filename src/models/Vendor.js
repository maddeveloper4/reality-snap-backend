const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    companyName: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    category: {
      type: String,
      required: true,
      enum: [
        'property_management', 'interiors', 'home_vastu',
        'furniture', 'electrical', 'decor', 'flooring_tiles',
      ],
    },
    description: { type: String, required: true },
    logo: String,
    coverImage: String,
    portfolio: [
      {
        title: String,
        description: String,
        images: [String],
        clientName: String,
        testimonial: String,
        completedDate: Date,
      },
    ],
    yearsInOperation: Number,
    teamSize: Number,
    cities: [String],
    address: {
      street: String,
      city: { type: String, required: true },
      state: String,
      pincode: String,
    },
    contactEmail: String,
    contactPhone: String,
    whatsappNumber: String,
    website: String,
    pricing: {
      type: { type: String, enum: ['per_day', 'per_project', 'hourly', 'custom'] },
      startingPrice: Number,
      currency: { type: String, default: 'INR' },
    },
    availability: { type: Boolean, default: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    subscriptionTier: { type: String, enum: ['free', 'premium'], default: 'free' },
    monthlyLeadLimit: { type: Number, default: 10 },
    leadsUsedThisMonth: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended', 'rejected'],
      default: 'pending',
    },
    views: { type: Number, default: 0 },
    inquiries: { type: Number, default: 0 },
  },
  { timestamps: true }
);

vendorSchema.index({ category: 1, 'address.city': 1 });
vendorSchema.index({ rating: -1 });
vendorSchema.index({ status: 1 });

module.exports = mongoose.model('Vendor', vendorSchema);
