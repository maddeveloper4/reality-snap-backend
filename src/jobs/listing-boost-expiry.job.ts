import { Property } from '../modules/property/property.model';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';

/**
 * Demotes standalone boosted or featured property listings whose boost window has expired.
 */
export const expireListingBoosts = async (): Promise<void> => {
  try {
    const now = new Date();

    const result = await Property.updateMany(
      {
        $or: [
          { isFeatured: true, featuredExpiresAt: { $ne: null, $lte: now } },
          { listingTier: { $in: ['featured', 'premium'] }, boostExpiresAt: { $ne: null, $lte: now } },
        ],
      },
      {
        $set: {
          isFeatured: false,
          listingTier: 'basic',
        },
      }
    );

    if (result.modifiedCount > 0) {
      await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
      logger.info(
        { count: result.modifiedCount },
        '[Jobs] Expired property listing boosts demoted to basic tier'
      );
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run listing boost expiry job');
  }
};
