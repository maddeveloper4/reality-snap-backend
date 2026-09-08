import { Property } from '../modules/property/property.model';
import { Lead } from '../modules/lead/lead.model';
import { Auction } from '../modules/auction/auction.model';
import { cacheSet } from '../utils/cache.service';
import { logger } from '../config/logger.config';

/**
 * Aggregates daily global metrics (views, leads, active listings, auctions)
 * and caches the rollup for rapid dashboard loading.
 */
export const aggregatePlatformAnalytics = async (): Promise<void> => {
  try {
    const [
      activeListings,
      totalViewsAgg,
      totalLeads,
      activeAuctions,
    ] = await Promise.all([
      Property.countDocuments({ status: 'available' }),
      Property.aggregate([
        { $match: { status: 'available' } },
        { $group: { _id: null, totalViews: { $sum: '$views' } } },
      ]),
      Lead.countDocuments(),
      Auction.countDocuments({ status: 'active' }),
    ]);

    const rollup = {
      activeListings,
      totalViews: totalViewsAgg[0]?.totalViews || 0,
      totalLeads,
      activeAuctions,
      aggregatedAt: new Date(),
    };

    await cacheSet('analytics:platform:daily-rollup', rollup, 24 * 60 * 60);
    logger.info(rollup, '[Jobs] Daily platform analytics rollup aggregated successfully');
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run analytics aggregation job');
  }
};
