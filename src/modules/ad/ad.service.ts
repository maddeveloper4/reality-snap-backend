import { Advertisement, AdPlacement, AdStatus } from './ad.model';
import { Types } from 'mongoose';
import { AppError } from '../../utils';
import { CreateAdInput, UpdateAdInput, MyAdsQueryInput } from './ad.validator';

export class AdService {
  /**
   * Retrieves all currently active ads within their valid date window.
   */
  static async getActiveAds(placement?: AdPlacement) {
    const now = new Date();
    const query: any = {
      status: 'active',
      startDate: { $lte: now },
      endDate: { $gte: now },
    };

    if (placement) {
      query.placement = placement;
    }

    const ads = await Advertisement.find(query).sort({ createdAt: -1 });

    // Increment impressions for fetched ads
    if (ads.length > 0) {
      const adIds = ads.map((ad) => ad._id);
      Advertisement.updateMany({ _id: { $in: adIds } }, { $inc: { impressions: 1 } }).exec();
    }

    return ads;
  }

  /**
   * Records a single ad impression (used by client-side impression beacons).
   */
  static async recordImpression(adId: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 400);
    }

    const ad = await Advertisement.findByIdAndUpdate(
      adId,
      { $inc: { impressions: 1 } },
      { new: true }
    );
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }
    return { id: ad._id, impressions: ad.impressions };
  }

  /**
   * Records a batch of ad impressions in a single atomic update.
   */
  static async recordBatchImpressions(adIds: string[]) {
    const validObjectIds = adIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    if (validObjectIds.length === 0) {
      throw new AppError('No valid advertisement IDs provided', 400);
    }

    await Advertisement.updateMany(
      { _id: { $in: validObjectIds } },
      { $inc: { impressions: 1 } }
    );

    return { message: `${validObjectIds.length} impressions recorded successfully` };
  }

  /**
   * Records an ad click and returns the target redirection URL.
   */
  static async recordClick(adId: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 400);
    }

    const updatedAd = await Advertisement.findByIdAndUpdate(
      adId,
      { $inc: { clicks: 1 } },
      { new: true }
    );
    if (!updatedAd) {
      throw new AppError('Advertisement not found', 404);
    }
    return updatedAd;
  }

  /**
   * Creates a new advertisement campaign for the authenticated advertiser.
   */
  static async createAd(data: CreateAdInput, advertiserId: string) {
    const ad = await Advertisement.create({
      ...data,
      advertiser: new Types.ObjectId(advertiserId),
    });
    return ad;
  }

  /**
   * Retrieves all ads created by a specific user with optional status and pagination.
   */
  static async getUserAds(userId: string, query?: MyAdsQueryInput) {
    const filter: Record<string, any> = {
      advertiser: new Types.ObjectId(userId),
    };

    if (query?.status) {
      filter.status = query.status;
    }
    if (query?.placement) {
      filter.placement = query.placement;
    }

    const page = query?.page || 1;
    const limit = query?.limit || 10;
    const skip = (page - 1) * limit;

    const [ads, total] = await Promise.all([
      Advertisement.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Advertisement.countDocuments(filter),
    ]);

    return {
      ads,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Retrieves a single advertisement campaign with ownership verification.
   */
  static async getAdById(adId: string, userId: string, userRole: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 404);
    }

    const ad = await Advertisement.findById(adId).populate('advertiser', 'name email');
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    if (userRole !== 'admin' && ad.advertiser._id?.toString() !== userId && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only view your own advertisement details', 403);
    }

    return ad;
  }

  /**
   * Updates an ad campaign status with strict IDOR ownership checks.
   */
  static async updateAdStatus(
    adId: string,
    userId: string,
    userRole: string,
    status: AdStatus
  ) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 404);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only modify your own advertisements', 403);
    }

    ad.status = status;
    await ad.save();
    return ad;
  }

  /**
   * Updates advertisement campaign details with ownership verification.
   */
  static async updateAd(
    adId: string,
    userId: string,
    userRole: string,
    data: UpdateAdInput
  ) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 404);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only modify your own advertisements', 403);
    }

    Object.assign(ad, data);
    await ad.save();
    return ad;
  }

  /**
   * Deletes an ad campaign with ownership verification.
   */
  static async deleteAd(adId: string, userId: string, userRole: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 404);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only delete your own advertisements', 403);
    }

    await Advertisement.deleteOne({ _id: adId });
    return { message: 'Advertisement campaign deleted successfully' };
  }

  /**
   * Retrieves analytics metrics (CTR, impressions, clicks) for an ad campaign.
   */
  static async getAdAnalytics(adId: string, userId: string, userRole: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 404);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only view analytics for your own advertisements', 403);
    }

    const impressions = ad.impressions || 0;
    const clicks = ad.clicks || 0;
    const ctr = impressions > 0 ? parseFloat(((clicks / impressions) * 100).toFixed(2)) : 0;

    const now = new Date();
    const isExpired = ad.endDate < now || ad.status === 'expired';
    const msRemaining = Math.max(0, ad.endDate.getTime() - now.getTime());
    const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));

    return {
      adId: ad._id,
      title: ad.title,
      placement: ad.placement,
      tier: ad.tier,
      status: ad.status,
      impressions,
      clicks,
      ctrPercentage: ctr,
      isExpired,
      daysRemaining,
      startDate: ad.startDate,
      endDate: ad.endDate,
    };
  }
}
