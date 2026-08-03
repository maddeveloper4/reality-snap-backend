const mongoose = require('mongoose');

const auctionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    description: String,
    propertyType: {
      type: String,
      required: true,
      enum: ['residential', 'commercial', 'land', 'industrial'],
    },
    propertySubType: String,
    auctionType: {
      type: String,
      required: true,
      enum: ['bank', 'drt', 'government', 'court'],
    },
    bankName: String,
    drtDetails: { tribunalName: String, caseNumber: String },
    address: {
      street: String,
      locality: String,
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: String,
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: '2dsphere' },
    },
    size: Number,
    sizeUnit: { type: String, default: 'sqft' },
    floor: Number,
    totalFloors: Number,
    structuralCondition: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'needs_renovation'],
    },
    images: [{ url: String, caption: String }],
    legalDocuments: [
      {
        title: String,
        type: { type: String, enum: ['possession_order', 'sale_notice', 'valuation_report', 'title_report', 'other'] },
        url: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    reservePrice: { type: Number, required: true },
    emdAmount: { type: Number, required: true },
    minimumBidIncrement: Number,
    inspectionDate: Date,
    inspectionTime: String,
    auctionDate: { type: Date, required: true },
    auctionTime: String,
    emdDeadline: Date,
    auctionPlatformUrl: String,
    contactPerson: {
      name: String,
      phone: String,
      email: String,
      designation: String,
    },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed', 'cancelled', 'no_bid'],
      default: 'upcoming',
    },
    isFeatured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    inquiries: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

auctionSchema.index({ location: '2dsphere' });

// Same trap as Property and Project: `location.type` defaults to 'Point', so an
// auction saved without coordinates carries `{ type: 'Point' }` and the
// 2dsphere index rejects it. Drop the incomplete sub-document.
auctionSchema.pre('save', function (next) {
  const coords = this.location && this.location.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) {
    this.set('location', undefined);
  }
  next();
});
auctionSchema.index({ 'address.city': 1, propertyType: 1 });
auctionSchema.index({ auctionDate: 1 });
auctionSchema.index({ reservePrice: 1 });
auctionSchema.index({ status: 1 });

module.exports = mongoose.model('Auction', auctionSchema);
