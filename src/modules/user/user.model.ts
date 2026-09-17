import { Schema, model, Document, Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import { IdGeneratorService } from '../../services/id-generator.service';

export type UserRole = 'buyer' | 'agent' | 'owner' | 'builder' | 'vendor' | 'admin';

export interface ISavedAddress {
  _id?: Types.ObjectId;
  label: string;
  line1?: string;
  landmark?: string;
  locality?: string;
  city: string;
  state: string;
  pincode?: string;
  isDefault: boolean;
  location?: {
    type: string;
    coordinates: number[];
  };
}

export interface IUserPreferences {
  notifications: boolean;
  currency: string;
  language: string;
}

export interface ISearchHistoryItem {
  query: string;
  filter?: Record<string, any>;
  searchedAt: Date;
}

export interface IDeviceToken {
  token: string;
  platform: 'ios' | 'android' | 'web';
  createdAt?: Date;
}

export interface IBiometricDevice {
  deviceId: string;
  deviceName?: string;
  tokenHash: string;
  publicKey?: string;
  createdAt: Date;
  lastUsedAt?: Date;
}

export interface IUserDocument extends Document<Types.ObjectId> {
  name: string;
  email: string;
  phone?: string;
  password?: string;
  role: UserRole;
  customId?: string;
  avatar?: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  otp?: {
    code: string;
    expiresAt: Date;
    type?: string;
  };
  lastLogin?: Date;
  isBanned: boolean;
  banReason?: string;
  isActive: boolean;
  preferences: IUserPreferences;
  savedAddresses: Types.DocumentArray<ISavedAddress & Document>;
  savedProperties: Types.ObjectId[];
  savedVendors: Types.ObjectId[];
  savedSearches: Array<{
    title: string;
    query: Record<string, any>;
    createdAt: Date;
  }>;
  searchHistory: ISearchHistoryItem[];
  deviceTokens?: IDeviceToken[];
  biometricDevices?: IBiometricDevice[];
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const savedAddressSchema = new Schema<ISavedAddress>({
  label: { type: String, default: 'home' },
  line1: { type: String },
  landmark: { type: String },
  locality: { type: String },
  city: { type: String, required: true, default: 'Hyderabad' },
  state: { type: String, required: true, default: 'Telangana' },
  pincode: { type: String },
  isDefault: { type: Boolean, default: false },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] },
  },
});

const biometricDeviceSchema = new Schema<IBiometricDevice>({
  deviceId: { type: String, required: true },
  deviceName: { type: String },
  tokenHash: { type: String, required: true },
  publicKey: { type: String },
  createdAt: { type: Date, default: Date.now },
  lastUsedAt: { type: Date, default: Date.now },
});

const userSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      index: true,
    },
    phone: { type: String, trim: true, maxlength: 20, sparse: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['buyer', 'agent', 'owner', 'builder', 'vendor', 'admin'],
      default: 'buyer',
      required: true,
      index: true,
    },
    customId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    avatar: { type: String, trim: true, default: null },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    otp: {
      code: { type: String },
      expiresAt: { type: Date },
      type: { type: String },
    },
    lastLogin: { type: Date },
    isBanned: { type: Boolean, default: false, index: true },
    banReason: { type: String },
    isActive: { type: Boolean, default: true },
    preferences: {
      notifications: { type: Boolean, default: true },
      currency: { type: String, default: 'INR' },
      language: { type: String, default: 'en' },
    },
    savedAddresses: [savedAddressSchema],
    savedProperties: [{ type: Schema.Types.ObjectId, ref: 'Property' }],
    savedVendors: [{ type: Schema.Types.ObjectId, ref: 'Vendor', default: [] }],
    savedSearches: [
      {
        title: { type: String, required: true },
        query: { type: Object, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    searchHistory: [
      {
        query: { type: String, required: true },
        filter: { type: Object },
        searchedAt: { type: Date, default: Date.now },
      },
    ],
    deviceTokens: [
      {
        token: { type: String, required: true },
        platform: { type: String, enum: ['ios', 'android', 'web'], default: 'android' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    biometricDevices: [biometricDeviceSchema],
  },
  { timestamps: true }
);

// Auto-generate unique customId for new users if not provided
userSchema.pre('validate', async function (next) {
  if (this.isNew && !this.customId) {
    try {
      this.customId = await IdGeneratorService.getNextId(this.role || 'buyer');
    } catch (error: any) {
      return next(error);
    }
  }
  next();
});

// Hash password before save if modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Compare password instance method
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = model<IUserDocument>('User', userSchema);
