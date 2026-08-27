import { Property } from '../modules/property/property.model';
import { Subscription } from '../modules/payment/subscription.model';
import { User } from '../modules/user/user.model';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';
import { sendEmail } from '../utils/email.service';
import { getSubscriptionExpiringAlertEmail } from '../utils/email-templates';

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
    { $set: { status: 'pending' } }
  );

  if (result.modifiedCount > 0) {
    await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
    logger.info({ count: result.modifiedCount }, '[Jobs] Stale property listings retired');
  }

  // Handle expired subscriptions and demote associated featured properties

  const expiredSubscriptions = await Subscription.find({
    status: 'active',
    endDate: { $lte: now },
  });

  if (expiredSubscriptions.length > 0) {
    const expiredUserIds = expiredSubscriptions.map((sub) => sub.user);

    await Subscription.updateMany(
      { _id: { $in: expiredSubscriptions.map((s) => s._id) } },
      { $set: { status: 'expired' } }
    );

    // Send expiration notification emails to affected users
    for (const sub of expiredSubscriptions) {
      User.findById(sub.user).then((user) => {
        if (user && user.email) {
          const emailData = getSubscriptionExpiringAlertEmail({
            subscriberName: user.name,
            planName: sub.plan,
            daysRemaining: 0,
            expirationDate: sub.endDate,
          });

          sendEmail({
            to: user.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    const demotedResult = await Property.updateMany(
      { owner: { $in: expiredUserIds }, listingTier: { $in: ['featured', 'premium'] } },
      { $set: { listingTier: 'standard', isFeatured: false } }
    );

    if (demotedResult.modifiedCount > 0) {
      await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
      logger.info({ count: demotedResult.modifiedCount }, '[Jobs] Expired subscription property tiers demoted to standard');
    }
  }

};
