import { Property } from '../modules/property/property.model';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';

interface LocalityAggregate {
  _id: { city: string; locality: string };
  propertyCount: number;
  averagePrice: number;
}

/**
 * Periodically precomputes locality property counts and price metrics.
 */
export const refreshLocationStatistics = async (): Promise<void> => {
  const aggregates = await Property.aggregate<LocalityAggregate>([
    { $match: { status: 'available' } },
    {
      $group: {
        _id: { city: '$address.city', locality: '$address.locality' },
        propertyCount: { $sum: 1 },
        averagePrice: { $avg: '$price' },
      },
    },
  ]);

  if (aggregates.length > 0) {
    await cacheInvalidateNamespace(CACHE_KEYS.contentLocation);
    logger.info(
      { totalLocalities: aggregates.length },
      '[Jobs] Location statistics precomputed and cache refreshed'
    );
  }
};
