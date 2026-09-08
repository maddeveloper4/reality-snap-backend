import { HotspotsService } from '../modules/analytics/hotspots.service';
import { cacheSet } from '../utils/cache.service';
import { logger } from '../config/logger.config';

const TARGET_CITIES = ['Hyderabad', 'Bengaluru', 'Mumbai', 'Delhi', 'Pune', undefined];

/**
 * Precomputes high-demand locality clusters and GeoJSON heatmaps for key real estate metros,
 * caching results in Redis for sub-millisecond API responses.
 */
export const precomputeHotspots = async (): Promise<void> => {
  try {
    let precomputedCount = 0;

    for (const city of TARGET_CITIES) {
      try {
        const data = await HotspotsService.getLocalityHotspots(city, 50);
        const cacheKey = `analytics:hotspots:${city ? city.toLowerCase() : 'all'}`;
        await cacheSet(cacheKey, data, 12 * 60 * 60); // 12 hours TTL
        precomputedCount++;
      } catch (err: any) {
        logger.warn({ err: err.message, city }, '[Jobs] Failed to precompute hotspots for city');
      }
    }

    logger.info({ precomputedMetros: precomputedCount }, '[Jobs] Locality hotspots and heatmaps precomputed into Redis');
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run hotspots aggregation job');
  }
};
