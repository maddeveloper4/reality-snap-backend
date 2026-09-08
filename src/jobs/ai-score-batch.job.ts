import { Property } from '../modules/property/property.model';
import { AIService } from '../modules/ai/ai.service';
import { cacheGet } from '../utils/cache.service';
import { logger } from '../config/logger.config';

/**
 * Pre-computes and caches AI investment scores for newly listed properties,
 * eliminating client latency when buyers view property investment analytics.
 */
export const warmPropertyAiScores = async (): Promise<void> => {
  try {
    const recentProperties = await Property.find({ status: 'available' })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    let precomputedCount = 0;

    for (const property of recentProperties) {
      const cacheKey = `ai:investment-score:${property._id}`;
      const existing = await cacheGet(cacheKey);

      if (!existing) {
        try {
          await AIService.calculateInvestmentScore(property);
          precomputedCount++;
        } catch (err: any) {
          logger.debug({ err: err.message, propertyId: property._id }, '[Jobs] Skipping AI score precompute for listing');
        }
      }
    }

    if (precomputedCount > 0) {
      logger.info({ precomputedCount }, '[Jobs] AI investment scores pre-warmed for recent properties');
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run AI score warming job');
  }
};
