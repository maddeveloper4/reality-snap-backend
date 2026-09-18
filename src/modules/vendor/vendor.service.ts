import { Vendor } from './vendor.model';
import {
  CreateVendorInput,
  UpdateVendorInput,
  SaveVendorDraftInput,
  PublishVendorInput,
  createVendorSchema,
  VendorQueryInput,
  normalizeVendorCategory,
} from './vendor.validator';
import { AppError, createSafeSearchRegExp, parsePaginationParams, buildPaginationMeta, buildDeterministicSort } from '../../utils';
import { Types } from 'mongoose';
import { KYCSubmission } from '../user/kyc.model';
import { User } from '../user/user.model';

export class VendorService {
  private static generateSlug(name: string): string {
    const cleanName = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${cleanName}-${randomSuffix}`;
  }

  static async createVendor(userId: string, input: CreateVendorInput) {
    const latestKYC = await KYCSubmission.findOne({ user: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .select('status');

    if (!latestKYC || latestKYC.status !== 'approved') {
      throw new AppError('Vendor KYC approval is required before creating a listing', 403);
    }

    const slug = this.generateSlug(input.name);

    const vendor = await Vendor.create({
      ...input,
      slug,
      owner: new Types.ObjectId(userId),
    });

    return vendor;
  }

  static async saveDraft(userId: string, input: SaveVendorDraftInput, targetDraftId?: string) {
    const draftId = targetDraftId || input.draftId;

    if (draftId && Types.ObjectId.isValid(draftId)) {
      const existingDraft = await Vendor.findById(draftId);
      if (!existingDraft) {
        throw new AppError('Draft vendor listing not found', 404);
      }

      if (existingDraft.owner?.toString() !== userId) {
        throw new AppError('Unauthorized: You can only update your own draft vendor listing', 403);
      }

      const { draftId: _ignored, ...fieldsToUpdate } = input;
      Object.assign(existingDraft, fieldsToUpdate);
      existingDraft.status = 'draft';
      await existingDraft.save();
      return existingDraft;
    }

    const { draftId: _ignored, ...fields } = input;
    const newDraft = new Vendor({
      ...fields,
      status: 'draft',
      owner: new Types.ObjectId(userId),
    });

    await newDraft.save();
    return newDraft;
  }

  static async publishDraft(vendorId: string, userId: string, fullData?: any) {
    if (!Types.ObjectId.isValid(vendorId)) {
      throw new AppError('Invalid vendor ID format', 400);
    }

    const latestKYC = await KYCSubmission.findOne({ user: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .select('status');

    if (!latestKYC || latestKYC.status !== 'approved') {
      throw new AppError('Vendor KYC approval is required before publishing a listing', 403);
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      throw new AppError('Vendor listing not found', 404);
    }

    if (vendor.owner?.toString() !== userId) {
      throw new AppError('Unauthorized: You can only publish your own vendor listing', 403);
    }

    if (vendor.status !== 'draft') {
      throw new AppError(`Cannot publish vendor listing: status is already ${vendor.status}`, 400);
    }

    if (fullData && typeof fullData === 'object') {
      const { draftId: _ignored, ...fields } = fullData;
      Object.assign(vendor, fields);
    }

    const validationObject: Record<string, any> = {
      name: vendor.name,
      category: vendor.category,
      primaryCategory: vendor.primaryCategory,
      subCategory: vendor.subCategory,
      supportedListingTypes: vendor.supportedListingTypes,
      services: vendor.services,
      description: vendor.description,
      phone: vendor.phone,
      email: vendor.email,
      website: vendor.website,
      city: vendor.city,
      address: vendor.address,
      yearsInOperation: vendor.yearsInOperation,
      completedProjects: vendor.completedProjects,
      teamSize: vendor.teamSize,
      cities: vendor.cities,
      availability: vendor.availability,
      whatsappNumber: vendor.whatsappNumber,
      pricing: vendor.pricing,
      logo: vendor.logo,
      coverImage: vendor.coverImage,
      portfolio: vendor.portfolio,
    };

    const parsed = createVendorSchema.safeParse(validationObject);
    if (!parsed.success) {
      const errorMessages = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
      throw new AppError(`Cannot publish draft due to missing required fields: ${errorMessages}`, 400);
    }

    if (!vendor.slug || vendor.slug.startsWith('draft-vendor-')) {
      vendor.slug = this.generateSlug(vendor.name);
    }

    vendor.status = 'active';
    await vendor.save();
    return vendor;
  }

  static async getVendors(query: VendorQueryInput) {
    const filter: Record<string, any> = {};

    if (query.status) {
      if (query.status !== 'all') {
        filter.status = query.status;
      } else {
        filter.status = { $ne: 'draft' };
      }
    } else {
      filter.status = { $ne: 'draft' };
    }

    if (query.category) {
      filter.category = normalizeVendorCategory(query.category) || query.category;
    }

    if (query.primaryCategory) {
      filter.primaryCategory = query.primaryCategory;
    }

    if (query.subCategory) {
      filter.subCategory = createSafeSearchRegExp(query.subCategory);
    }

    if (query.supportedListingType) {
      filter.supportedListingTypes = query.supportedListingType;
    }

    if (query.city) {
      filter.city = createSafeSearchRegExp(query.city);
    }

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      filter.$or = [{ name: safeRegex }, { city: safeRegex }, { description: safeRegex }];
    }

    if (query.rating) {
      filter.rating = { $gte: Number(query.rating) };
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter['pricing.startingPrice'] = {};
      if (query.minPrice !== undefined) filter['pricing.startingPrice'].$gte = Number(query.minPrice);
      if (query.maxPrice !== undefined) filter['pricing.startingPrice'].$lte = Number(query.maxPrice);
    }

    if (query.minCompletedProjects !== undefined) {
      filter.completedProjects = { $gte: Number(query.minCompletedProjects) };
    }

    // Append subcategories and specializations to full-text search fallback
    const keywords: string[] = [];
    if (query.subcategories) {
      const subs = Array.isArray(query.subcategories) ? query.subcategories : [query.subcategories];
      keywords.push(...subs);
    }
    if (query.specializations) {
      const specs = Array.isArray(query.specializations) ? query.specializations : [query.specializations];
      keywords.push(...specs);
    }

    if (keywords.length > 0) {
      const keywordRegexes = keywords.map((kw) => createSafeSearchRegExp(kw));
      const keywordOr = keywordRegexes.map((regex) => ({
        $or: [{ name: regex }, { description: regex }],
      }));

      if (filter.$or) {
        // If there's already a search query, use $and to combine both conditions
        filter.$and = [{ $or: filter.$or }, { $or: keywordOr.flatMap((k) => k.$or) }];
        delete filter.$or;
      } else {
        filter.$or = keywordOr.flatMap((k) => k.$or);
      }
    }

    const skip = (query.page - 1) * query.limit;
    const sort = buildDeterministicSort({ rating: -1, createdAt: -1 });

    const [vendors, total] = await Promise.all([
      Vendor.find(filter).sort(sort).skip(skip).limit(query.limit),
      Vendor.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      vendors,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async getMyListings(userId: string, queryParams?: Record<string, any>) {
    const { page, limit, skip } = parsePaginationParams(queryParams, 10, 50);
    const sort = buildDeterministicSort({ createdAt: -1 });
    const filter = { owner: new Types.ObjectId(userId) };

    const [vendors, total] = await Promise.all([
      Vendor.find(filter).sort(sort).skip(skip).limit(limit),
      Vendor.countDocuments(filter),
    ]);

    return {
      vendors,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  static async getVendorById(id: string, currentUserId?: string) {
    const isObjectId = Types.ObjectId.isValid(id);
    const query = isObjectId ? { _id: id } : { slug: id.toLowerCase() };
    const vendor = await Vendor.findOne(query);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    if (vendor.status === 'draft') {
      const ownerId = vendor.owner?.toString();
      if (!currentUserId || ownerId !== currentUserId) {
        throw new AppError('Vendor profile not found', 404);
      }
    }

    return vendor;
  }

  static async updateVendor(id: string, userId: string, userRole: string, input: UpdateVendorInput) {
    const vendor = await Vendor.findById(id);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    if (vendor.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to update this vendor profile', 403);
    }

    Object.assign(vendor, input);
    await vendor.save();

    return vendor;
  }

  static async deleteVendor(id: string, userId: string, userRole: string) {
    const vendor = await Vendor.findById(id);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    if (vendor.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to delete this vendor profile', 403);
    }

    await Vendor.deleteOne({ _id: id });
    if (Types.ObjectId.isValid(id)) {
      await User.updateMany(
        { savedVendors: new Types.ObjectId(id) },
        { $pull: { savedVendors: new Types.ObjectId(id) } }
      );
    }
    return { message: 'Vendor profile deleted successfully' };
  }

  static async verifyVendor(id: string, isVerified: boolean, _adminUserId: string) {
    const vendor = await Vendor.findById(id);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    vendor.isVerified = isVerified;
    await vendor.save();

    return vendor;
  }

  static async getAvailableSlots(vendorId: string, date?: string) {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    let slots = vendor.bookingSlots || [];

    if (date) {
      slots = slots.filter((s) => s.date === date);
    }

    return {
      vendorId,
      vendorName: vendor.name,
      workingHours: vendor.workingHours,
      workingDays: vendor.workingDays,
      slots,
    };
  }

  static async addBookingSlots(vendorId: string, userId: string, userRole: string, newSlots: Array<{ date: string; timeSlot: string }>) {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    if (vendor.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to manage slots for this vendor', 403);
    }

    const currentSlots = vendor.bookingSlots ? [...vendor.bookingSlots] : [];

    const createdSlots = newSlots.map((s) => ({
      _id: new Types.ObjectId(),
      date: s.date,
      timeSlot: s.timeSlot,
      status: 'available' as const,
      createdAt: new Date(),
    }));

    currentSlots.push(...createdSlots);
    vendor.bookingSlots = currentSlots as any;
    await vendor.save();

    return {
      message: `${createdSlots.length} booking slots added successfully`,
      slots: createdSlots,
    };
  }

  static async bookSlot(vendorId: string, userId: string, input: { slotId: string; clientName: string; clientPhone: string; clientEmail?: string; userNotes?: string }) {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    const slots = vendor.bookingSlots ? [...vendor.bookingSlots] : [];
    const slotIndex = slots.findIndex((s) => s._id?.toString() === input.slotId);

    if (slotIndex === -1) {
      throw new AppError('Booking slot not found', 404);
    }

    if (slots[slotIndex].status !== 'available') {
      throw new AppError(`Slot is not available for booking (status: ${slots[slotIndex].status})`, 400);
    }

    slots[slotIndex].status = 'booked';
    slots[slotIndex].bookedBy = new Types.ObjectId(userId);
    slots[slotIndex].clientName = input.clientName;
    slots[slotIndex].clientPhone = input.clientPhone;
    slots[slotIndex].clientEmail = input.clientEmail;
    slots[slotIndex].userNotes = input.userNotes;

    vendor.bookingSlots = slots as any;
    await vendor.save();

    return {
      message: 'Consultation slot booked successfully',
      vendor: { id: vendor._id, name: vendor.name, category: vendor.category, phone: vendor.phone },
      bookedSlot: slots[slotIndex],
    };
  }

  static async updateSlotStatus(vendorId: string, slotId: string, userId: string, userRole: string, status: 'available' | 'booked' | 'blocked') {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    if (vendor.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to update slots for this vendor', 403);
    }

    const slots = vendor.bookingSlots ? [...vendor.bookingSlots] : [];
    const slot = slots.find((s) => s._id?.toString() === slotId);

    if (!slot) {
      throw new AppError('Booking slot not found', 404);
    }

    slot.status = status;
    if (status === 'available') {
      slot.bookedBy = undefined;
      slot.clientName = undefined;
      slot.clientPhone = undefined;
      slot.clientEmail = undefined;
      slot.userNotes = undefined;
    }

    vendor.bookingSlots = slots as any;
    await vendor.save();

    return {
      message: `Slot status updated to ${status}`,
      slot,
    };
  }

  static async deleteBookingSlot(vendorId: string, slotId: string, userId: string, userRole: string) {
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      throw new AppError('Vendor profile not found', 404);
    }

    if (vendor.owner?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to delete slots for this vendor', 403);
    }

    const currentSlots = vendor.bookingSlots ? [...vendor.bookingSlots] : [];
    const initialLength = currentSlots.length;
    const remainingSlots = currentSlots.filter((s) => s._id?.toString() !== slotId);

    if (remainingSlots.length === initialLength) {
      throw new AppError('Booking slot not found', 404);
    }

    vendor.bookingSlots = remainingSlots as any;
    await vendor.save();

    return {
      message: 'Booking slot deleted successfully',
    };
  }

  static calculateVendorProfileCompletion(vendor: any): {
    percentage: number;
    breakdown: Record<string, number>;
    missingFields: string[];
  } {
    let score = 0;
    const missing: string[] = [];

    // Basic Info (Max 40)
    let basic = 0;
    if (vendor.name) basic += 10; else missing.push('Business Name');
    if (vendor.phone) basic += 10; else missing.push('Phone Number');
    if (vendor.email) basic += 5; else missing.push('Email Address');
    if (vendor.category) basic += 5; else missing.push('Vendor Category');
    if (vendor.description && vendor.description.length >= 20) basic += 5; else missing.push('Business Description (min 20 chars)');
    if (vendor.logo) basic += 5; else missing.push('Company Logo');
    score += basic;

    // Operational Details (Max 30)
    let operations = 0;
    if (vendor.city) operations += 10; else missing.push('Operating City');
    if (vendor.address) operations += 5; else missing.push('Store / Office Address');
    if (vendor.yearsInOperation) operations += 5; else missing.push('Years in Operation');
    if (vendor.pricing?.startingPrice) operations += 5; else missing.push('Pricing / Starting Price');
    if (vendor.workingHours?.start && vendor.workingHours?.end) operations += 5; else missing.push('Working Hours');
    score += operations;

    // Capabilities & Portfolio (Max 30)
    let capabilities = 0;
    if (vendor.primaryCategory) capabilities += 10; else missing.push('Primary Category (Residential / Commercial)');
    if (Array.isArray(vendor.supportedListingTypes) && vendor.supportedListingTypes.length > 0) capabilities += 5;
    else missing.push('Supported Listing Types (Sell/Rent/Lease)');
    const portfolioCount = Array.isArray(vendor.portfolio) ? vendor.portfolio.length : 0;
    if (portfolioCount >= 2) capabilities += 10;
    else if (portfolioCount >= 1) { capabilities += 5; missing.push('Add more portfolio items (min 2)'); }
    else missing.push('Portfolio Showcase (min 2 items)');
    if (vendor.isVerified) capabilities += 5; else missing.push('Business Verification Badge');
    score += capabilities;

    return {
      percentage: Math.min(100, Math.round(score)),
      breakdown: { basicInfo: basic, operationalDetails: operations, capabilitiesAndPortfolio: capabilities },
      missingFields: missing,
    };
  }
}

