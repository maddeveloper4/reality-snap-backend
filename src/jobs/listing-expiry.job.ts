import { Property } from '../modules/property/property.model';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';

/**
 * Retires property listings whose `expiresAt` timestamp has elapsed.
 */
export const expireStaleListings = async (): Promise<void> => {
  const now = new Date();

  const result = await Property.updateMany(
    {
      status: 'available',
      expiresAt: { $ne: null, $lte: now },
    },
    { $set: { status: 'expired' } }
  );

  if (result.modifiedCount > 0) {
    await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
    logger.info({ count: result.modifiedCount }, '[Jobs] Stale property listings retired');
  }
};
