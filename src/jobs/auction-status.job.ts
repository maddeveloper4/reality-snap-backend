import { Auction } from '../modules/auction/auction.model';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';

/**
 * Advances auction lifecycle states based on scheduled start and end timestamps.
 */
export const syncAuctionStatuses = async (): Promise<void> => {
  const now = new Date();

  // Upcoming → Active once start time passes
  const startingAuctions = await Auction.find({
    status: 'upcoming',
    startTime: { $lte: now },
  }).select('_id');

  if (startingAuctions.length > 0) {
    const ids = startingAuctions.map((a) => a._id);
    await Auction.updateMany(
      { _id: { $in: ids } },
      { $set: { status: 'active' } }
    );

    await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
    await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);

    logger.info({ count: ids.length }, '[Jobs] Auctions moved from upcoming to active');
  }

  // Active → Completed once end time passes
  const endingAuctions = await Auction.find({
    status: 'active',
    endTime: { $lte: now },
  }).select('_id');

  if (endingAuctions.length > 0) {
    const ids = endingAuctions.map((a) => a._id);
    await Auction.updateMany(
      { _id: { $in: ids } },
      { $set: { status: 'completed' } }
    );

    await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
    await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);

    logger.info({ count: ids.length }, '[Jobs] Auctions moved from active to completed');
  }
};
