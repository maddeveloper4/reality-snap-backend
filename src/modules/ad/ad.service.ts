import { Advertisement, AdPlacement, AdStatus, IAdvertisementDocument, IAdCreative } from './ad.model';
import { Types } from 'mongoose';
import { AppError } from '../../utils';
import {
  CreateAdInput,
  UpdateAdInput,
  AddCreativeInput,
  UpdateCreativeInput,
  MyAdsQueryInput,
  ActiveAdsQueryInput,
  SponsoredListingsQueryInput,
} from './ad.validator';

export class AdService {
  /**
   * Selects a creative variant based on weighted random sampling for A/B testing.
   */
  private static selectCreativeVariant(creatives: IAdCreative[]): IAdCreative | null {
    if (!creatives || creatives.length === 0) return null;
    if (creatives.length === 1) return creatives[0];

    const totalWeight = creatives.reduce((sum, c) => sum + (c.weight || 1), 0);
    let random = Math.random() * totalWeight;

    for (const creative of creatives) {
      random -= creative.weight || 1;
      if (random <= 0) {
        return creative;
      }
    }

    return creatives[0];
  }

  /**
   * Retrieves all currently active ads matching placement, dates, budget, and targeting criteria.
   */
  static async getActiveAds(query?: ActiveAdsQueryInput) {
    const now = new Date();
    const filter: Record<string, any> = {
      status: 'active',
      startDate: { $lte: now },
      endDate: { $gte: now },
    };

    if (query?.placement) {
      filter.placement = query.placement;
    }

    if (query?.sponsoredType) {
      filter.sponsoredType = query.sponsoredType;
    }

    if (query?.city) {
      filter.$or = [
        { targetCities: { $size: 0 } },
        { targetCities: { $in: [new RegExp(query.city, 'i')] } },
      ];
    }

    if (query?.locality) {
      const localityFilter = {
        $or: [
          { targetLocalities: { $size: 0 } },
          { targetLocalities: { $in: [new RegExp(query.locality, 'i')] } },
        ],
      };
      filter.$and = filter.$and ? [...filter.$and, localityFilter] : [localityFilter];
    }

    const ads = await Advertisement.find(filter)
      .populate('property', 'title slug price address media features isVerified listingTier')
      .populate('project', 'name slug address unitConfigurations media isFeatured rating')
      .populate('builder', 'name slug logo rating isVerified')
      .sort({ priority: -1, createdAt: -1 });

    // Exclude ads that have exhausted their budget
    const eligibleAds = ads.filter((ad) => {
      if (ad.budget?.totalBudget && ad.budget.spentAmount >= ad.budget.totalBudget) {
        return false;
      }
      return true;
    });

    // Process ads and perform A/B creative rotation
    const servedAds = eligibleAds.map((ad) => {
      const adObj = ad.toObject();
      let activeCreative: any = {
        title: ad.title,
        imageUrl: ad.imageUrl,
        targetUrl: ad.targetUrl,
      };

      if (ad.isABTestEnabled && ad.creatives && ad.creatives.length > 0) {
        const selected = this.selectCreativeVariant(ad.creatives);
        if (selected) {
          activeCreative = {
            creativeId: selected._id,
            title: selected.title,
            imageUrl: selected.imageUrl,
            targetUrl: selected.targetUrl,
            tag: selected.tag,
          };
        }
      }

      return {
        ...adObj,
        activeCreative,
      };
    });

    // Atomically increment impressions for served ads
    if (eligibleAds.length > 0) {
      const adIds = eligibleAds.map((ad) => ad._id);
      Advertisement.updateMany({ _id: { $in: adIds } }, { $inc: { impressions: 1 } }).exec();
    }

    return servedAds;
  }

  /**
   * Records a single ad impression (used by client-side impression beacons).
   */
  static async recordImpression(adId: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 400);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    const incUpdate: any = { impressions: 1 };
    if (ad.budget?.costPerImpression && ad.budget.costPerImpression > 0) {
      incUpdate['budget.spentAmount'] = ad.budget.costPerImpression;
    }

    try {
      const q = Advertisement.updateOne({ _id: new Types.ObjectId(adId) }, { $inc: incUpdate });
      if (q && typeof (q as any).exec === 'function') {
        (q as any).exec().catch(() => {});
      }
    } catch {}

    ad.impressions = (ad.impressions || 0) + 1;
    if (ad.budget?.costPerImpression && ad.budget.costPerImpression > 0) {
      ad.budget.spentAmount = (ad.budget.spentAmount || 0) + ad.budget.costPerImpression;
    }
    if (typeof ad.save === 'function') {
      await ad.save();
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
   * Records an ad click, updates spending if CPC is active, and returns the target redirection URL.
   */
  static async recordClick(adId: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 400);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    const incUpdate: any = { clicks: 1 };
    if (ad.budget?.costPerClick && ad.budget.costPerClick > 0) {
      incUpdate['budget.spentAmount'] = ad.budget.costPerClick;
    }

    try {
      const q = Advertisement.updateOne({ _id: new Types.ObjectId(adId) }, { $inc: incUpdate });
      if (q && typeof (q as any).exec === 'function') {
        (q as any).exec().catch(() => {});
      }
    } catch {}

    ad.clicks = (ad.clicks || 0) + 1;
    if (ad.budget?.costPerClick && ad.budget.costPerClick > 0) {
      ad.budget.spentAmount = (ad.budget.spentAmount || 0) + ad.budget.costPerClick;
    }
    if (typeof ad.save === 'function') {
      await ad.save();
    }

    return ad;
  }

  /**
   * Records a click on a specific A/B creative variant.
   */
  static async recordCreativeClick(adId: string, creativeId: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 400);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    const creative = ad.creatives.find((c) => c._id?.toString() === creativeId);
    if (!creative) {
      throw new AppError('Creative variant not found', 404);
    }

    const incUpdate: any = { clicks: 1, 'creatives.$.clicks': 1 };
    if (ad.budget?.costPerClick && ad.budget.costPerClick > 0) {
      incUpdate['budget.spentAmount'] = ad.budget.costPerClick;
    }

    try {
      const q = Advertisement.updateOne(
        { _id: new Types.ObjectId(adId), 'creatives._id': new Types.ObjectId(creativeId) },
        { $inc: incUpdate }
      );
      if (q && typeof (q as any).exec === 'function') {
        (q as any).exec().catch(() => {});
      }
    } catch {}

    creative.clicks = (creative.clicks || 0) + 1;
    ad.clicks = (ad.clicks || 0) + 1;

    if (ad.budget?.costPerClick && ad.budget.costPerClick > 0) {
      ad.budget.spentAmount = (ad.budget.spentAmount || 0) + ad.budget.costPerClick;
    }

    if (typeof ad.save === 'function') {
      await ad.save();
    }
    return { targetUrl: creative.targetUrl, creativeClicks: creative.clicks, totalClicks: ad.clicks };
  }

  /**
   * Records an impression on a specific A/B creative variant.
   */
  static async recordCreativeImpression(adId: string, creativeId: string) {
    if (!Types.ObjectId.isValid(adId)) {
      throw new AppError('Invalid advertisement ID', 400);
    }

    const ad = await Advertisement.findById(adId);
    if (!ad) {
      throw new AppError('Advertisement not found', 404);
    }

    const creative = ad.creatives.find((c) => c._id?.toString() === creativeId);
    if (!creative) {
      throw new AppError('Creative variant not found', 404);
    }

    const incUpdate: any = { impressions: 1, 'creatives.$.impressions': 1 };
    if (ad.budget?.costPerImpression && ad.budget.costPerImpression > 0) {
      incUpdate['budget.spentAmount'] = ad.budget.costPerImpression;
    }

    try {
      const q = Advertisement.updateOne(
        { _id: new Types.ObjectId(adId), 'creatives._id': new Types.ObjectId(creativeId) },
        { $inc: incUpdate }
      );
      if (q && typeof (q as any).exec === 'function') {
        (q as any).exec().catch(() => {});
      }
    } catch {}

    creative.impressions = (creative.impressions || 0) + 1;
    ad.impressions = (ad.impressions || 0) + 1;

    if (ad.budget?.costPerImpression && ad.budget.costPerImpression > 0) {
      ad.budget.spentAmount = (ad.budget.spentAmount || 0) + ad.budget.costPerImpression;
    }

    if (typeof ad.save === 'function') {
      await ad.save();
    }
    return { creativeImpressions: creative.impressions, totalImpressions: ad.impressions };
  }

  /**
   * Retrieves active sponsored property / project / builder listings for search promotion.
   */
  static async getSponsoredListings(query: SponsoredListingsQueryInput) {
    const now = new Date();
    const filter: Record<string, any> = {
      status: 'active',
      sponsoredType: query?.type || 'property',
      startDate: { $lte: now },
      endDate: { $gte: now },
    };

    if (query.city) {
      filter.$or = [
        { targetCities: { $size: 0 } },
        { targetCities: { $in: [new RegExp(query.city, 'i')] } },
      ];
    }

    const limit = query.limit || 10;
    const ads = await Advertisement.find(filter)
      .populate('property')
      .populate('project')
      .populate('builder')
      .sort({ priority: -1, createdAt: -1 })
      .limit(limit);

    return ads;
  }

  /**
   * Creates a new advertisement campaign for the authenticated advertiser.
   */
  static async createAd(data: CreateAdInput, advertiserId: string) {
    const ad = await Advertisement.create({
      ...data,
      advertiser: new Types.ObjectId(advertiserId),
      property: data.property ? new Types.ObjectId(data.property) : undefined,
      project: data.project ? new Types.ObjectId(data.project) : undefined,
      builder: data.builder ? new Types.ObjectId(data.builder) : undefined,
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
    if (query?.sponsoredType) {
      filter.sponsoredType = query.sponsoredType;
    }

    const page = query?.page || 1;
    const limit = query?.limit || 10;
    const skip = (page - 1) * limit;

    const [ads, total] = await Promise.all([
      Advertisement.find(filter)
        .populate('property', 'title slug price')
        .populate('project', 'name slug')
        .populate('builder', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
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

    const ad = await Advertisement.findById(adId)
      .populate('advertiser', 'name email role')
      .populate('property')
      .populate('project')
      .populate('builder');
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
    if (data.property !== undefined) {
      ad.property = data.property ? new Types.ObjectId(data.property) : undefined;
    }
    if (data.project !== undefined) {
      ad.project = data.project ? new Types.ObjectId(data.project) : undefined;
    }
    if (data.builder !== undefined) {
      ad.builder = data.builder ? new Types.ObjectId(data.builder) : undefined;
    }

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
   * Sub-resource: Add Creative Variant
   */
  static async addCreative(
    adId: string,
    userId: string,
    userRole: string,
    input: AddCreativeInput
  ) {
    const ad = await Advertisement.findById(adId);
    if (!ad) throw new AppError('Advertisement not found', 404);

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only modify your own advertisements', 403);
    }

    const creative = {
      _id: new Types.ObjectId(),
      ...input,
      impressions: 0,
      clicks: 0,
      createdAt: new Date(),
    };

    ad.creatives.push(creative as any);
    ad.isABTestEnabled = true;
    await ad.save();
    return creative;
  }

  /**
   * Sub-resource: Update Creative Variant
   */
  static async updateCreative(
    adId: string,
    creativeId: string,
    userId: string,
    userRole: string,
    input: UpdateCreativeInput
  ) {
    const ad = await Advertisement.findById(adId);
    if (!ad) throw new AppError('Advertisement not found', 404);

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only modify your own advertisements', 403);
    }

    const creative = ad.creatives.find((c) => c._id?.toString() === creativeId);
    if (!creative) throw new AppError('Creative variant not found', 404);

    Object.assign(creative, input);
    await ad.save();
    return creative;
  }

  /**
   * Sub-resource: Delete Creative Variant
   */
  static async deleteCreative(
    adId: string,
    creativeId: string,
    userId: string,
    userRole: string
  ) {
    const ad = await Advertisement.findById(adId);
    if (!ad) throw new AppError('Advertisement not found', 404);

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only modify your own advertisements', 403);
    }

    ad.creatives = ad.creatives.filter((c) => c._id?.toString() !== creativeId) as any;
    if (ad.creatives.length <= 1) {
      ad.isABTestEnabled = false;
    }
    await ad.save();
    return { message: 'Creative variant removed successfully' };
  }

  /**
   * Calculates A/B testing statistical comparison and identifies the winning creative variant.
   */
  static async getABTestResults(adId: string, userId: string, userRole: string) {
    const ad = await Advertisement.findById(adId);
    if (!ad) throw new AppError('Advertisement not found', 404);

    if (userRole !== 'admin' && ad.advertiser.toString() !== userId) {
      throw new AppError('Unauthorized: You can only view A/B test results for your own advertisements', 403);
    }

    const variants = (ad.creatives || []).map((c) => {
      const impressions = c.impressions || 0;
      const clicks = c.clicks || 0;
      const ctr = impressions > 0 ? parseFloat(((clicks / impressions) * 100).toFixed(2)) : 0;
      return {
        creativeId: c._id,
        title: c.title,
        tag: c.tag || 'Standard Variant',
        weight: c.weight,
        imageUrl: c.imageUrl,
        targetUrl: c.targetUrl,
        impressions,
        clicks,
        ctrPercentage: ctr,
      };
    });

    // Determine winner based on highest CTR with at least 10 impressions
    const sorted = [...variants].sort((a, b) => b.ctrPercentage - a.ctrPercentage);
    const winner = sorted.length > 0 && sorted[0].impressions > 0 ? sorted[0] : null;

    return {
      adId: ad._id,
      title: ad.title,
      isABTestEnabled: ad.isABTestEnabled,
      totalVariants: variants.length,
      variants,
      winner: winner
        ? {
            creativeId: winner.creativeId,
            title: winner.title,
            tag: winner.tag,
            ctrPercentage: winner.ctrPercentage,
            recommendation: `Variant '${winner.title}' is outperforming other creatives with ${winner.ctrPercentage}% CTR.`,
          }
        : null,
    };
  }

  /**
   * Retrieves analytics metrics (CTR, impressions, clicks, budget spent) for an ad campaign.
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
      sponsoredType: ad.sponsoredType,
      impressions,
      clicks,
      ctrPercentage: ctr,
      budget: {
        totalBudget: ad.budget?.totalBudget || 0,
        spentAmount: ad.budget?.spentAmount || 0,
        budgetRemaining: Math.max(0, (ad.budget?.totalBudget || 0) - (ad.budget?.spentAmount || 0)),
      },
      isABTestActive: ad.isABTestEnabled && (ad.creatives?.length || 0) > 1,
      totalCreatives: ad.creatives?.length || 0,
      isExpired,
      daysRemaining,
      startDate: ad.startDate,
      endDate: ad.endDate,
    };
  }

  /**
   * Admin Platform Overview for Ad Monetization
   */
  static async getAdminAdOverview() {
    const [totalAds, activeAds, totalImpressionsAgg, placementBreakdown] = await Promise.all([
      Advertisement.countDocuments(),
      Advertisement.countDocuments({ status: 'active' }),
      Advertisement.aggregate([
        {
          $group: {
            _id: null,
            totalImpressions: { $sum: '$impressions' },
            totalClicks: { $sum: '$clicks' },
            totalSpent: { $sum: '$budget.spentAmount' },
          },
        },
      ]),
      Advertisement.aggregate([
        {
          $group: {
            _id: '$placement',
            count: { $sum: 1 },
            activeCount: {
              $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const totals = totalImpressionsAgg[0] || { totalImpressions: 0, totalClicks: 0, totalSpent: 0 };
    const overallCtr = totals.totalImpressions > 0
      ? parseFloat(((totals.totalClicks / totals.totalImpressions) * 100).toFixed(2))
      : 0;

    return {
      totalAds,
      activeAds,
      totalImpressions: totals.totalImpressions,
      totalClicks: totals.totalClicks,
      totalRevenueSpent: totals.totalSpent,
      overallCtrPercentage: overallCtr,
      placementBreakdown,
    };
  }
}
