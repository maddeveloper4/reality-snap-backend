import { Auction } from '../modules/auction/auction.model';
import { AuctionRegistration } from '../modules/auction/auction-registration.model';
import { Property } from '../modules/property/property.model';
import { NotificationService } from '../modules/notification/notification.service';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';

import { User } from '../modules/user/user.model';
import { sendEmail } from '../utils/email.service';
import { getAuctionWinnerSettlementEmail, getAuctionOwnerConcludedEmail } from '../utils/email-templates';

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
  });

  if (endingAuctions.length > 0) {
    const ids = endingAuctions.map((a) => a._id);

    // Process auction settlement and notifications
    for (const auction of endingAuctions) {
      try {
        const completedAt = new Date();
        const meetsReserve =
          !auction.reservePrice ||
          (auction.currentHighestBid !== undefined && auction.currentHighestBid >= auction.reservePrice);
        const winnerId = (auction.highestBidder && meetsReserve) ? auction.highestBidder.toString() : null;
        const winningBidAmount = (auction.highestBidder && meetsReserve) ? auction.currentHighestBid : null;

        await Auction.updateOne(
          { _id: auction._id },
          {
            $set: {
              status: 'completed',
              completedAt,
              winnerId: (auction.highestBidder && meetsReserve) ? auction.highestBidder : null,
              winningBidAmount,
            },
          }
        );

        if (auction.property) {
          await Property.updateOne(
            { _id: auction.property, status: 'in-auction' },
            { $set: { status: winnerId ? 'sold' : 'available' } }
          ).catch(() => {});
        }

        if (winnerId) {
          // Notify Winning Bidder (In-App)
          NotificationService.createNotification(winnerId, {
            title: 'Auction Won!',
            message: `Congratulations! You won the auction for "${auction.title}" with a bid of ₹${auction.currentHighestBid.toLocaleString('en-IN')}.`,
            type: 'auction',
          }).catch(() => {});

          // Notify Winning Bidder (Branded Email)
          User.findById(winnerId).then((winner) => {
            if (winner && winner.email) {
              const emailData = getAuctionWinnerSettlementEmail({
                winnerName: winner.name,
                auctionTitle: auction.title,
                auctionId: auction._id.toString(),
                winningBid: auction.currentHighestBid,
                reservePrice: auction.reservePrice,
              });

              sendEmail({
                to: winner.email,
                subject: emailData.subject,
                text: emailData.text,
                html: emailData.html,
              }).catch(() => {});
            }
          }).catch(() => {});

          // Mark winner's registration record
          await AuctionRegistration.updateOne(
            { auction: auction._id, user: auction.highestBidder },
            { $set: { status: 'approved' } }
          ).catch(() => {});

          // Notify all other registered participants
          try {
            const otherParticipants = await AuctionRegistration.find({
              auction: auction._id,
              user: { $ne: auction.highestBidder },
            }).select('user');

            for (const reg of otherParticipants) {
              if (reg.user) {
                NotificationService.createNotification(reg.user.toString(), {
                  title: 'Auction Closed',
                  message: `The auction for "${auction.title}" has concluded.`,
                  type: 'auction',
                }).catch(() => {});
              }
            }
          } catch {}
        }

        // Notify Property Owner (In-App & Branded Email)
        const property = await Property.findById(auction.property).select('owner');
        if (property?.owner) {
          NotificationService.createNotification(property.owner.toString(), {
            title: 'Auction Concluded',
            message: `Your live auction for "${auction.title}" has concluded with a winning bid of ₹${auction.currentHighestBid.toLocaleString('en-IN')}.`,
            type: 'system',
          }).catch(() => {});

          User.findById(property.owner).then((owner) => {
            if (owner && owner.email) {
              const emailData = getAuctionOwnerConcludedEmail({
                ownerName: owner.name,
                auctionTitle: auction.title,
                auctionId: auction._id.toString(),
                winningBid: auction.currentHighestBid,
                status: 'completed',
              });

              sendEmail({
                to: owner.email,
                subject: emailData.subject,
                text: emailData.text,
                html: emailData.html,
              }).catch(() => {});
            }
          }).catch(() => {});
        }
      } catch (err: any) {
        logger.error({ err: err.message, auctionId: auction._id }, '[Jobs] Failed to process auction completion settlement');
      }
    }

    await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
    await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);

    logger.info({ count: ids.length }, '[Jobs] Auctions moved from active to completed');
  }
};

