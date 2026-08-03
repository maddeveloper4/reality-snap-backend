const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    avatar: { type: String, default: '' },
    role: {
      type: String,
      enum: ['buyer', 'agent', 'owner', 'vendor', 'builder', 'admin', 'moderator', 'content_manager'],
      default: 'buyer',
    },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    preferences: {
      language: { type: String, enum: ['en', 'te'], default: 'en' },
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
      currency: { type: String, default: 'INR' },
      city: { type: String, trim: true },
      notifications: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: true },
        push: { type: Boolean, default: true },
        whatsapp: { type: Boolean, default: true },
      },
    },
    savedProperties: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
    // Addresses captured by the app's location flow (reference screen 26).
    // Kept on the user rather than a separate collection: they're small, always
    // read with the profile, and never queried independently.
    savedAddresses: [
      {
        label: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
        line1: String,
        landmark: String,
        locality: String,
        city: { type: String, default: 'Hyderabad' },
        state: { type: String, default: 'Telangana' },
        pincode: String,
        // Set when the user drops a pin on the map picker; optional so an
        // address typed by hand is still valid.
        location: {
          type: { type: String, enum: ['Point'], default: 'Point' },
          coordinates: { type: [Number] },
        },
        isDefault: { type: Boolean, default: false },
      },
    ],
    searchHistory: [
      {
        query: Object,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    kycStatus: {
      type: String,
      enum: ['pending', 'submitted', 'verified', 'rejected'],
      default: 'pending',
    },
    kycDocuments: [
      {
        type: { type: String },
        url: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    fcmTokens: [String],
    otp: { code: String, expiresAt: Date },
    refreshToken: { type: String, select: false },
    lastLogin: Date,
    loginHistory: [{ ip: String, userAgent: String, timestamp: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

userSchema.index({ phone: 1 });
userSchema.index({ role: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.getSignedJwtToken = function () {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

userSchema.methods.getRefreshToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE,
  });
};

module.exports = mongoose.model('User', userSchema);
