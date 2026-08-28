import { Subscription } from '../modules/payment/subscription.model';
import { Property } from '../modules/property/property.model';
import { User } from '../modules/user/user.model';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';
import { sendEmail } from '../utils/email.service';
import { getSubscriptionExpiringAlertEmail } from '../utils/email-templates';

/**
 * Manages subscription lifecycle: transitions lapsed subscriptions to expired,
 * demotes premium listings, and dispatches automated expiration notices.
 */
export const processSubscriptionLifecycle = async (): Promise<{ expiredCount: number; reminderCount: number }> => {
  const now = new Date();
  let expiredCount = 0;
  let reminderCount = 0;

  // 1. Process lapsed subscriptions
  const expiredSubscriptions = await Subscription.find({
    status: 'active',
    endDate: { $lte: now },
  });

  if (expiredSubscriptions.length > 0) {
    const expiredIds = expiredSubscriptions.map((s) => s._id);
    const expiredUserIds = expiredSubscriptions.map((s) => s.user);

    await Subscription.updateMany(
      { _id: { $in: expiredIds } },
      { $set: { status: 'expired', autoRenew: false } }
    );

    expiredCount = expiredSubscriptions.length;

    // Send expiry emails
    for (const sub of expiredSubscriptions) {
      try {
        const user = await User.findById(sub.user);
        if (user && user.email) {
          const emailData = getSubscriptionExpiringAlertEmail({
            subscriberName: user.name,
            planName: sub.plan,
            daysRemaining: 0,
            expirationDate: sub.endDate,
          });

          await sendEmail({
            to: user.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          });
        }
      } catch (err: any) {
        logger.warn({ err: err.message, subId: sub._id }, '[Jobs] Failed to send subscription expiry email');
      }
    }

    // Demote premium / featured property listings to standard tier
    const demoted = await Property.updateMany(
      { owner: { $in: expiredUserIds }, listingTier: { $in: ['featured', 'premium'] } },
      { $set: { listingTier: 'standard', isFeatured: false } }
    );

    if (demoted.modifiedCount > 0) {
      await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
      logger.info({ count: demoted.modifiedCount }, '[Jobs] Demoted listing tiers for expired subscribers');
    }
  }

  // 2. Send 3-day advance renewal reminder notices
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

  const impendingExpiringSubs = await Subscription.find({
    status: 'active',
    endDate: { $gte: twoDaysFromNow, $lte: threeDaysFromNow },
  });

  for (const sub of impendingExpiringSubs) {
    try {
      const user = await User.findById(sub.user);
      if (user && user.email) {
        const daysRemaining = Math.max(1, Math.ceil((sub.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
        const emailData = getSubscriptionExpiringAlertEmail({
          subscriberName: user.name,
          planName: sub.plan,
          daysRemaining,
          expirationDate: sub.endDate,
        });

        await sendEmail({
          to: user.email,
          subject: emailData.subject,
          text: emailData.text,
          html: emailData.html,
        });
        reminderCount++;
      }
    } catch (err: any) {
      logger.warn({ err: err.message, subId: sub._id }, '[Jobs] Failed to send subscription reminder email');
    }
  }

  return { expiredCount, reminderCount };
};
