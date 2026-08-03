const mongoose = require('mongoose');
const slugify = require('slugify');

const propertySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    description: { type: String, required: true },
    propertyType: {
      type: String,
      required: true,
      enum: ['residential', 'commercial', 'land'],
    },
    propertySubType: {
      type: String,
      enum: [
        'apartment', 'villa', 'independent_house', 'penthouse', 'studio',
        'office', 'shop', 'showroom', 'warehouse', 'co_working',
        'residential_plot', 'commercial_plot', 'agricultural_land', 'industrial_land',
      ],
    },
    listingType: {
      type: String,
      required: true,
      enum: ['buy', 'rent', 'pg'],
    },
    price: { type: Number, required: true },
    pricePerSqFt: { type: Number },
    maintenanceCharges: { type: Number, default: 0 },
    isNegotiable: { type: Boolean, default: false },
    priceHistory: [{ price: Number, date: { type: Date, default: Date.now } }],

    size: { type: Number, required: true },
    sizeUnit: { type: String, enum: ['sqft', 'sqm', 'acres', 'hectares'], default: 'sqft' },
    carpetArea: { type: Number },
    builtUpArea: { type: Number },
    superBuiltUpArea: { type: Number },
    plotArea: { type: Number },

    bedrooms: { type: Number, min: 0 },
    bathrooms: { type: Number, min: 0 },
    balconies: { type: Number, min: 0, default: 0 },
    floor: { type: Number },
    totalFloors: { type: Number },
    facing: {
      type: String,
      enum: ['north', 'south', 'east', 'west', 'north_east', 'north_west', 'south_east', 'south_west'],
    },
    age: {
      type: String,
      enum: ['under_construction', 'less_than_1', '1_to_3', '3_to_5', '5_to_10', 'more_than_10'],
    },
    possessionStatus: {
      type: String,
      enum: ['ready_to_move', 'under_construction', 'upcoming'],
    },
    possessionDate: Date,
    furnishing: {
      type: String,
      enum: ['furnished', 'semi_furnished', 'unfurnished'],
    },
    parking: { covered: { type: Number, default: 0 }, open: { type: Number, default: 0 } },

    amenities: [String],
    highlights: [String],

    address: {
      street: String,
      locality: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: String,
      landmark: String,
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' },
    },
    localityInfo: {
      avgPricePerSqFt: Number,
      priceRangeMin: Number,
      priceRangeMax: Number,
      trendDirection: { type: String, enum: ['up', 'down', 'stable'] },
      rating: { type: Number, min: 1, max: 5 },
    },

    images: [
      {
        url: { type: String, required: true },
        caption: String,
        isPrimary: { type: Boolean, default: false },
        order: Number,
      },
    ],
    videos: [{ url: String, caption: String, type: { type: String, enum: ['walkthrough', 'drone', 'other'] } }],
    virtualTour: { url: String, provider: String },
    floorPlan: [{ url: String, label: String }],
    aerialView: { url: String, boundaryCoordinates: [[Number]] },

    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    listingTier: { type: String, enum: ['free', 'paid', 'featured', 'premium'], default: 'free' },
    isVerified: { type: Boolean, default: false },
    verificationDocuments: [{ type: { type: String }, url: String, status: String }],
    status: {
      type: String,
      enum: ['draft', 'pending', 'active', 'paused', 'sold', 'rented', 'expired', 'rejected'],
      default: 'pending',
    },
    rejectionReason: String,
    expiresAt: Date,

    aiScore: {
      overall: { type: Number, min: 0, max: 10 },
      rentalYield: Number,
      capitalAppreciation: Number,
      proximityScore: Number,
      infrastructureScore: Number,
      demandSupplyScore: Number,
      details: String,
      lastCalculated: Date,
    },
    growthPrediction: {
      oneYear: { percentage: Number, confidence: Number },
      threeYear: { percentage: Number, confidence: Number },
      fiveYear: { percentage: Number, confidence: Number },
      drivers: [String],
      lastCalculated: Date,
    },
    legalAnalysis: {
      reraCompliant: Boolean,
      titleRisk: { type: String, enum: ['low', 'medium', 'high'] },
      encumbranceFlags: [String],
      environmentalFlags: [String],
      details: String,
      lastAnalyzed: Date,
    },
    stagingImages: [{ url: String, roomType: String, style: String, isAiGenerated: { type: Boolean, default: true } }],

    views: { type: Number, default: 0 },
    uniqueVisitors: { type: Number, default: 0 },
    inquiries: { type: Number, default: 0 },
    contactRequests: { type: Number, default: 0 },
    saves: { type: Number, default: 0 },

    emiOptions: {
      bankPartners: [{ bankName: String, interestRate: Number, maxTenure: Number }],
    },
    reraNumber: String,

    comparable: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
  },
  { timestamps: true }
);

propertySchema.index({ location: '2dsphere' });
propertySchema.index({ 'address.city': 1, propertyType: 1, listingType: 1 });
propertySchema.index({ price: 1 });
propertySchema.index({ status: 1 });
propertySchema.index({ owner: 1 });
propertySchema.index({ createdAt: -1 });

// `location.type` defaults to 'Point', so Mongoose materialises
// `location: { type: 'Point' }` even when no coordinates were supplied. The
// 2dsphere index then rejects the document ("Can't extract geo keys ... Point
// must be an array or object"), which made it impossible to create a listing
// without a lat/lng. Drop the incomplete sub-document so geo stays optional.
function normaliseGeoLocation(doc) {
  const coords = doc.location && doc.location.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) {
    doc.set('location', undefined);
  }
}

propertySchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = slugify(this.title, { lower: true, strict: true }) + '-' + this._id;
  }
  if (this.price && this.size) {
    this.pricePerSqFt = Math.round(this.price / this.size);
  }
  normaliseGeoLocation(this);
  next();
});

propertySchema.statics.getLocalityStats = async function (city, locality) {
  const stats = await this.aggregate([
    { $match: { 'address.city': city, 'address.locality': locality, status: 'active' } },
    {
      $group: {
        _id: null,
        avgPricePerSqFt: { $avg: '$pricePerSqFt' },
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
        count: { $sum: 1 },
      },
    },
  ]);
  return stats[0] || null;
};

module.exports = mongoose.model('Property', propertySchema);
