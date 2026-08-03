const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    description: { type: String, required: true },
    builder: { type: mongoose.Schema.Types.ObjectId, ref: 'Builder', required: true },
    propertyType: { type: String, required: true, enum: ['residential', 'commercial', 'mixed'] },
    status: {
      type: String,
      enum: ['upcoming', 'under_construction', 'ready_to_move', 'completed'],
      default: 'under_construction',
    },
    priceRange: {
      min: { type: Number, required: true },
      max: { type: Number, required: true },
    },
    pricePerSqFt: { min: Number, max: Number },
    totalUnits: Number,
    availableUnits: Number,
    soldUnits: Number,
    configurations: [
      {
        type: { type: String },
        size: { min: Number, max: Number },
        sizeUnit: { type: String, default: 'sqft' },
        price: { min: Number, max: Number },
      },
    ],
    address: {
      locality: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: String,
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' },
    },
    images: [{ url: String, caption: String, isPrimary: { type: Boolean, default: false } }],
    videos: [{ url: String, caption: String, type: { type: String, enum: ['walkthrough', 'drone', 'construction_update'] } }],
    floorPlans: [{ url: String, label: String, configuration: String }],
    brochureUrl: String,
    virtualTour: { url: String, provider: String },
    amenities: [String],
    specifications: [{ category: String, items: [{ name: String, detail: String }] }],
    reraNumber: { type: String },
    reraVerificationUrl: String,
    possessionDate: Date,
    launchDate: Date,
    timeline: [
      {
        milestone: String,
        expectedDate: Date,
        completedDate: Date,
        status: { type: String, enum: ['pending', 'in_progress', 'completed'] },
      },
    ],
    bankPartners: [
      {
        bankName: String,
        interestRate: Number,
        maxLoanPercentage: Number,
      },
    ],
    aiReport: {
      investmentScore: Number,
      growthPotential: String,
      riskFactors: [String],
      highlights: [String],
      lastGenerated: Date,
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    isFeatured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    inquiries: { type: Number, default: 0 },
    siteVisitRequests: { type: Number, default: 0 },
  },
  { timestamps: true }
);

projectSchema.index({ location: '2dsphere' });

// Same trap as Property: `location.type` defaults to 'Point', so Mongoose
// materialises `location: { type: 'Point' }` even with no coordinates and the
// 2dsphere index rejects the document ("Can't extract geo keys"). Drop the
// incomplete sub-document so geo stays optional.
projectSchema.pre('save', function (next) {
  const coords = this.location && this.location.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) {
    this.set('location', undefined);
  }
  next();
});
projectSchema.index({ 'address.city': 1, propertyType: 1 });
projectSchema.index({ 'priceRange.min': 1, 'priceRange.max': 1 });
projectSchema.index({ builder: 1 });

module.exports = mongoose.model('Project', projectSchema);
