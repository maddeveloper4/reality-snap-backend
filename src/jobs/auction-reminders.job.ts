import { Auction } from '../modules/auction/auction.model';
import { AuctionRegistration } from '../modules/auction/auction-registration.model';
import { NotificationService } from '../modules/notification/notification.service';
import { logger } from '../config/logger.config';

/**
 * Dispatches advance reminder notifications to registered auction participants
 * at 24-hour and 1-hour milestones before auction start.
 */
export const dispatchAuctionReminders = async (): Promise<void> => {
  try {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);

    // 1. Process 24-hour advance reminders
    const auctions24h = await Auction.find({
      status: 'upcoming',
      reminder24hSent: { $ne: true },
      startTime: { $gt: in1Hour, $lte: in24Hours },
    });

    for (const auction of auctions24h) {
      try {
        const registrations = await AuctionRegistration.find({
          auction: auction._id,
        }).select('user');

        for (const reg of registrations) {
          if (reg.user) {
            NotificationService.createNotification(reg.user.toString(), {
              title: 'Auction Reminder: Starting in 24 Hours',
              message: `The live auction for "${auction.title}" begins tomorrow at ${auction.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Make sure your EMD is verified.`,
              type: 'auction',
            }).catch(() => {});
          }
        }

        auction.reminder24hSent = true;
        await auction.save();
        logger.info({ auctionId: auction._id, participantCount: registrations.length }, '[Jobs] 24h auction reminders dispatched');
      } catch (err: any) {
        logger.error({ err: err.message, auctionId: auction._id }, '[Jobs] Failed to send 24h auction reminder');
      }
    }

    // 2. Process 1-hour advance reminders
    const auctions1h = await Auction.find({
      status: 'upcoming',
      reminder1hSent: { $ne: true },
      startTime: { $gt: now, $lte: in1Hour },
    });

    for (const auction of auctions1h) {
      try {
        const registrations = await AuctionRegistration.find({
          auction: auction._id,
        }).select('user');

        for (const reg of registrations) {
          if (reg.user) {
            NotificationService.createNotification(reg.user.toString(), {
              title: 'Auction Starting Soon (1 Hour)',
              message: `The live auction for "${auction.title}" starts in less than an hour! Enter the auction room to prepare your bids.`,
              type: 'auction',
            }).catch(() => {});
          }
        }

        auction.reminder1hSent = true;
        await auction.save();
        logger.info({ auctionId: auction._id, participantCount: registrations.length }, '[Jobs] 1h auction reminders dispatched');
      } catch (err: any) {
        logger.error({ err: err.message, auctionId: auction._id }, '[Jobs] Failed to send 1h auction reminder');
      }
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run auction reminders job');
  }
};
