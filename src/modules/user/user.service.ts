import { User, IUserDocument } from './user.model';
import { Session } from '../auth/session.model';
import {
  UpdateProfileInput,
  ChangePasswordInput,
  SaveAddressInput,
  UpdatePreferencesInput,
  AdminUserQueryInput,
  AdminUpdateUserInput,
  AdminCreateUserInput,
} from './user.validator';
import { AppError, createSafeSearchRegExp, buildPaginationMeta } from '../../utils';
import { Types } from 'mongoose';
import { Vendor } from '../vendor/vendor.model';
import { Agent } from '../agent/agent.model';
import { Builder } from '../builder/builder.model';
import { Role } from '../role/role.model';
import { IdGeneratorService } from '../../services/id-generator.service';


export class UserService {
  static async ensureCustomId(user: IUserDocument): Promise<string> {
    if (user.customId) {
      return user.customId;
    }

    let assignedId: string | null = null;
    let roleSlug = 'buyer';
    if (user.role && typeof user.role === 'object' && 'slug' in user.role) {
      roleSlug = (user.role as any).slug;
    } else if (typeof user.role === 'string' && !Types.ObjectId.isValid(user.role)) {
      roleSlug = user.role;
    } else if (user.role && Types.ObjectId.isValid(user.role)) {
      try {
        const roleDoc: any = await Role.findById(user.role).select('slug').lean();
        if (roleDoc?.slug) roleSlug = roleDoc.slug;
      } catch {}
    }

    try {
      if (roleSlug === 'vendor') {
        const vendor = await Vendor.findOne({ owner: user._id }).select('vendorId');
        if (vendor?.vendorId) assignedId = vendor.vendorId;
      } else if (roleSlug === 'agent') {
        const agent = await Agent.findOne({ user: user._id }).select('agentId');
        if (agent?.agentId) assignedId = agent.agentId;
      } else if (roleSlug === 'builder') {
        const builder = await Builder.findOne({ owner: user._id }).select('builderId');
        if (builder?.builderId) assignedId = builder.builderId;
      }

      if (!assignedId) {
        assignedId = await IdGeneratorService.getNextId(roleSlug);
      }

      await User.updateOne({ _id: user._id }, { $set: { customId: assignedId } });
      user.customId = assignedId;
    } catch (error) {
      const latest: any = await User.findById(user._id);
      if (latest && latest.customId) {
        assignedId = latest.customId;
        user.customId = latest.customId;
      }
    }

    return assignedId || user.customId || '';
  }

  static async getUserById(userId: string) {
    const user = await User.findById(userId).populate('savedProperties');
    if (!user) {
      throw new AppError('User not found', 404);
    }
    if (user.role && Types.ObjectId.isValid(user.role)) {
      await user.populate('role');
    }
    if (!user.customId) {
      await this.ensureCustomId(user);
    }
    return user;
  }

  static async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (input.name) user.name = input.name;
    if (input.phone) user.phone = input.phone;
    if (input.avatar !== undefined) user.avatar = input.avatar as string | undefined;
    if (input.bio !== undefined) user.bio = input.bio;
    if (input.city !== undefined) user.city = input.city;
    if (input.preferences) {
      user.preferences = {
        ...user.preferences,
        ...input.preferences,
      };
    }

    await user.save();
    return user;
  }

  static async deleteMyAccount(userId: string) {
    const user = await User.findByIdAndDelete(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    await Session.deleteMany({ userId: user._id });
    return { message: 'Account deleted successfully' };
  }

  static async changePassword(userId: string, input: ChangePasswordInput) {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const isMatch = await user.comparePassword(input.currentPassword);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 400);
    }

    user.password = input.newPassword;
    await user.save();
  }

  /**
   * Toggles property saved state.
   */
  static async toggleSaveProperty(userId: string, propertyId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const existsIndex = user.savedProperties.findIndex(
      (id) => id.toString() === propertyId.toString()
    );

    let isSaved = false;
    if (existsIndex >= 0) {
      user.savedProperties.splice(existsIndex, 1);
    } else {
      user.savedProperties.push(new Types.ObjectId(propertyId));
      isSaved = true;
    }

    await user.save();
    return { isSaved, savedProperties: user.savedProperties };
  }

  /**
   * Save a vendor to user's favorites
   */
  static async saveVendor(userId: string, vendorId: string) {
    if (!Types.ObjectId.isValid(vendorId)) {
      throw new AppError('Invalid vendor ID', 400);
    }

    const vendorExists = await Vendor.exists({ _id: vendorId });
    if (!vendorExists) {
      throw new AppError('Vendor not found', 404);
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $addToSet: { savedVendors: new Types.ObjectId(vendorId) } },
      { new: true }
    );
    if (!user) {
      throw new AppError('User not found', 404);
    }

    return { message: 'Vendor saved successfully' };
  }

  /**
   * Unsave a vendor from user's favorites
   */
  static async unsaveVendor(userId: string, vendorId: string) {
    if (!Types.ObjectId.isValid(vendorId)) {
      throw new AppError('Invalid vendor ID', 400);
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $pull: { savedVendors: new Types.ObjectId(vendorId) } },
      { new: true }
    );
    if (!user) {
      throw new AppError('User not found', 404);
    }

    return { message: 'Vendor removed from saved vendors' };
  }

  /**
   * Get user's saved vendors (populated)
   */
  static async getSavedVendors(userId: string, query?: { page?: number; limit?: number }) {
    const user = await User.findById(userId).populate({
      path: 'savedVendors',
      model: 'Vendor',
    });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Filter out null / deleted vendors gracefully
    const activeVendors = ((user.savedVendors || []) as any[]).filter(
      (v) => v !== null && typeof v === 'object' && v._id
    );

    // Optional pagination
    if (query?.page || query?.limit) {
      const page = Math.max(1, Number(query.page) || 1);
      const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
      const total = activeVendors.length;
      const startIndex = (page - 1) * limit;
      const paginatedVendors = activeVendors.slice(startIndex, startIndex + limit);

      return {
        vendors: paginatedVendors,
        meta: buildPaginationMeta(page, limit, total),
      };
    }

    return {
      vendors: activeVendors,
    };
  }

  static async saveSearch(userId: string, title: string, query: Record<string, any>) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    user.savedSearches.push({
      title,
      query,
      createdAt: new Date(),
    });

    await user.save();
    return user.savedSearches;
  }

  // --- Saved Addresses Management ---

  static async getSavedAddresses(userId: string) {
    const user = await User.findById(userId).select('savedAddresses');
    if (!user) throw new AppError('User not found', 404);
    return user.savedAddresses || [];
  }

  static async addSavedAddress(userId: string, input: SaveAddressInput) {
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    const isDefault = !!input.isDefault || user.savedAddresses.length === 0;

    if (isDefault) {
      user.savedAddresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    const newAddress: any = {
      label: input.label || 'home',
      line1: input.line1,
      landmark: input.landmark,
      locality: input.locality,
      city: input.city || 'Hyderabad',
      state: input.state || 'Telangana',
      pincode: input.pincode,
      isDefault,
    };

    if (Number.isFinite(input.lat) && Number.isFinite(input.lng)) {
      newAddress.location = {
        type: 'Point',
        coordinates: [input.lng!, input.lat!],
      };
    }

    user.savedAddresses.push(newAddress);
    await user.save();

    return user.savedAddresses[user.savedAddresses.length - 1];
  }

  static async deleteSavedAddress(userId: string, addressId: string) {
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    const address = user.savedAddresses.id(addressId);
    if (!address) throw new AppError('Address not found', 404);

    address.deleteOne();
    await user.save();

    return { message: 'Address removed successfully' };
  }

  // --- Preferences ---

  static async updatePreferences(userId: string, input: UpdatePreferencesInput) {
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    if (input.notifications !== undefined) user.preferences.notifications = input.notifications;
    if (input.currency) user.preferences.currency = input.currency;
    if (input.language) user.preferences.language = input.language;

    await user.save();
    return user.preferences;
  }

  // --- Search History ---

  static async getSearchHistory(userId: string) {
    const user = await User.findById(userId).select('searchHistory');
    if (!user) throw new AppError('User not found', 404);
    return user.searchHistory.slice(-20);
  }

  static async clearSearchHistory(userId: string) {
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    user.searchHistory = [];
    await user.save();
    return { message: 'Search history cleared successfully' };
  }

  // --- Staff / Admin User Administration ---

  static async listUsersAdmin(input: AdminUserQueryInput) {
    const { page, limit, search, role, isBanned } = input;
    const filter: Record<string, any> = {};

    if (role) {
      if (Types.ObjectId.isValid(role)) {
        filter.role = new Types.ObjectId(role);
      } else {
        const roleDoc = await Role.findOne({ slug: role.toLowerCase().trim() }).select('_id');
        if (roleDoc) {
          filter.role = roleDoc._id;
        } else {
          filter.role = role;
        }
      }
    }
    if (isBanned !== undefined) filter.isBanned = isBanned;
    if (search && search.trim()) {
      const safeRegex = createSafeSearchRegExp(search.trim());
      filter.$or = [
        { name: safeRegex },
        { email: safeRegex },
        { phone: safeRegex },
        { customId: safeRegex },
      ];
    }

    const skip = (page - 1) * limit;
    let findQuery: any = User.find(filter);
    
    const [users, total] = await Promise.all([
      findQuery.sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    // Lazy-backfill any returned users missing customId and conditionally populate role
    for (const user of users) {
      if (!user.customId) {
        await this.ensureCustomId(user);
      }
      if (user.role && Types.ObjectId.isValid(user.role)) {
        await user.populate('role');
      }
    }

    return {
      users,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  static async getUserByIdAdmin(id: string) {
    const user = await User.findById(id).populate('savedProperties');
    if (!user) throw new AppError('User not found', 404);
    if (!user.customId) {
      await this.ensureCustomId(user);
    }
    return user;
  }

  static async updateUserAdmin(id: string, input: AdminUpdateUserInput) {
    const updateData: any = { ...input };
    if (updateData.role && !Types.ObjectId.isValid(updateData.role)) {
      const roleDoc = await Role.findOne({ slug: updateData.role.toLowerCase().trim() });
      if (roleDoc) {
        updateData.role = roleDoc._id;
      }
    }

    const user = await User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
    if (!user) throw new AppError('User not found', 404);
    if (user.role && Types.ObjectId.isValid(user.role)) {
      await user.populate('role');
    }
    if (!user.customId) {
      await this.ensureCustomId(user);
    }
    return user;
  }

  static async banUser(id: string, reason: string) {
    const user = await User.findById(id);
    if (!user) throw new AppError('User not found', 404);

    user.isBanned = true;
    user.banReason = reason;
    await user.save();
    return user;
  }

  static async unbanUser(id: string) {
    const user = await User.findById(id);
    if (!user) throw new AppError('User not found', 404);

    user.isBanned = false;
    user.banReason = undefined;
    await user.save();
    return user;
  }

  static async deleteUserAdmin(id: string) {
    const user = await User.findByIdAndDelete(id);
    if (!user) throw new AppError('User not found', 404);
    return { message: 'User deleted successfully by admin' };
  }

  static async createUserAdmin(input: AdminCreateUserInput) {
    const existing = await User.findOne({ email: input.email.toLowerCase() });
    if (existing) {
      throw new AppError('An account with this email address already exists', 409);
    }

    let roleId: any = input.role;
    if (input.role && !Types.ObjectId.isValid(input.role)) {
      const roleDoc = await Role.findOne({ slug: input.role.toLowerCase().trim() });
      if (roleDoc) {
        roleId = roleDoc._id;
      }
    }

    const user = await User.create({
      name: input.name,
      email: input.email.toLowerCase(),
      password: input.password,
      role: roleId,
      phone: input.phone,
      category: input.category,
      isEmailVerified: input.isEmailVerified ?? true,
    });
    if (!user.customId) {
      await this.ensureCustomId(user);
    }
    const userObj = user.toObject();
    delete (userObj as any).password;
    (userObj as any).customId = user.customId || userObj.customId;
    return userObj;
  }

  static async backfillAllMissingCustomIds() {
    const roles = ['vendor', 'agent', 'builder', 'owner', 'buyer', 'admin'] as const;
    const stats: Record<string, number> = {};

    for (const role of roles) {
      const usersWithoutId = await User.find({
        role,
        $or: [{ customId: { $exists: false } }, { customId: null }, { customId: '' }],
      }).sort({ createdAt: 1 });

      let count = 0;
      for (const user of usersWithoutId) {
        try {
          const customId = await this.ensureCustomId(user);
          if (customId) count++;
        } catch (err) {
          console.error(`[Backfill] Failed to backfill user ${user._id}:`, err);
        }
      }
      stats[role] = count;
    }

    // Sync Vendor profiles
    const vendorsWithoutId = await Vendor.find({
      $or: [{ vendorId: { $exists: false } }, { vendorId: null }, { vendorId: '' }],
    });
    let vendorCount = 0;
    for (const v of vendorsWithoutId) {
      if (v.owner) {
        const ownerUser = await User.findById(v.owner).select('customId');
        if (ownerUser?.customId) {
          try {
            await Vendor.updateOne({ _id: v._id }, { $set: { vendorId: ownerUser.customId } });
            vendorCount++;
          } catch (err: any) {
            console.error(`[Backfill] Failed to update vendorId for vendor ${v._id}:`, err.message);
          }
        }
      }
    }
    stats['vendorProfilesUpdated'] = vendorCount;

    // Sync Agent profiles
    const agentsWithoutId = await Agent.find({
      $or: [{ agentId: { $exists: false } }, { agentId: null }, { agentId: '' }],
    });
    let agentCount = 0;
    for (const a of agentsWithoutId) {
      if (a.user) {
        const userDoc = await User.findById(a.user).select('customId');
        if (userDoc?.customId) {
          try {
            await Agent.updateOne({ _id: a._id }, { $set: { agentId: userDoc.customId } });
            agentCount++;
          } catch (err: any) {
            console.error(`[Backfill] Failed to update agentId for agent ${a._id}:`, err.message);
          }
        }
      }
    }
    stats['agentProfilesUpdated'] = agentCount;

    // Sync Builder profiles
    const buildersWithoutId = await Builder.find({
      $or: [{ builderId: { $exists: false } }, { builderId: null }, { builderId: '' }],
    });
    let builderCount = 0;
    for (const b of buildersWithoutId) {
      if (b.owner) {
        const ownerDoc = await User.findById(b.owner).select('customId');
        if (ownerDoc?.customId) {
          await Builder.updateOne({ _id: b._id }, { $set: { builderId: ownerDoc.customId } });
          builderCount++;
        }
      }
    }
    stats['builderProfilesUpdated'] = builderCount;

    console.log('[Backfill] Missing Custom IDs backfill finished:', stats);
    return stats;
  }
}
