const mongoose = require('mongoose');

const builderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    companyName: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    logo: String,
    coverImage: String,
    description: { type: String, required: true },
    foundingYear: Number,
    headquarters: String,
    operationalCities: [String],
    reraNumbers: [{ state: String, number: String }],
    totalProjectsCompleted: { type: Number, default: 0 },
    totalUnitsDelivered: { type: Number, default: 0 },
    completedProjects: [
      {
        name: String,
        location: String,
        totalUnits: Number,
        handoverYear: Number,
        images: [String],
      },
    ],
    ongoingProjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Project' }],
    upcomingProjects: [
      {
        name: String,
        location: String,
        expectedLaunch: Date,
        description: String,
      },
    ],
    contactEmail: String,
    contactPhone: String,
    website: String,
    socialMedia: {
      facebook: String,
      instagram: String,
      linkedin: String,
      youtube: String,
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    subscriptionTier: { type: String, enum: ['free', 'silver', 'gold', 'platinum'], default: 'free' },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended', 'rejected'],
      default: 'pending',
    },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

builderSchema.index({ 'operationalCities': 1 });
builderSchema.index({ rating: -1 });
builderSchema.index({ status: 1 });

module.exports = mongoose.model('Builder', builderSchema);
