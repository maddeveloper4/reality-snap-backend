import { Property } from '../modules/property/property.model';
import { cacheInvalidateNamespace, CACHE_KEYS } from '../utils/cache.service';
import { logger } from '../config/logger.config';
import { sendEmail } from '../utils/email.service';
import { getPropertyExpiredEmail, getPropertyExpiringAlertEmail } from '../utils/email-templates';
import { NotificationService } from '../modules/notification/notification.service';

/**
 * Manages 45-day property listing validity:
 * 1. Transitions expired listings (expiresAt <= now) to 'expired' and alerts owners.
 * 2. Sends 5-day advance renewal reminder notices (Day 40) before listing expires.
 */
export const expireStaleListings = async (): Promise<{ expiredCount: number; reminderCount: number }> => {
  const now = new Date();
  let expiredCount = 0;
  let reminderCount = 0;

  // 1. Fetch properties about to be expired to send owner alerts
  let staleProperties: any[] = [];
  try {
    const staleQuery = Property.find({
      status: 'available',
      expiresAt: { $ne: null, $lte: now },
    });
    if (staleQuery && typeof staleQuery.populate === 'function') {
      staleProperties = await staleQuery.populate('owner', 'name email').catch(() => []);
    }
  } catch {
    // Non-fatal query error fallback
  }

  // Retire listings in database
  const result = await Property.updateMany(
    {
      status: 'available',
      expiresAt: { $ne: null, $lte: now },
    },
    { $set: { status: 'expired' } }
  );

  expiredCount = result?.modifiedCount || 0;

  if (expiredCount > 0) {
    await cacheInvalidateNamespace(CACHE_KEYS.propertyList);
    logger.info({ count: expiredCount }, '[Jobs] Stale property listings retired after 45-day expiration');

    // Notify owners of expired listings
    if (Array.isArray(staleProperties) && staleProperties.length > 0) {
      for (const prop of staleProperties) {
        try {
          const owner = prop.owner as any;
          const ownerId = owner?._id ? owner._id.toString() : prop.owner?.toString();

          if (ownerId) {
            NotificationService.createNotification(ownerId, {
              title: 'Property Listing Expired',
              message: `Your property listing "${prop.title}" has reached its 45-day active period and is now expired. Renew now to reactivate buyer inquiries.`,
              type: 'property_update',
              link: `/dashboard/listings`,
            }).catch(() => {});
          }

          if (owner && owner.email) {
            const emailData = getPropertyExpiredEmail({
              ownerName: owner.name,
              propertyTitle: prop.title,
              propertyId: prop._id?.toString() || '',
            });

            await sendEmail({
              to: owner.email,
              subject: emailData.subject,
              text: emailData.text,
              html: emailData.html,
            }).catch(() => {});
          }
        } catch (err: any) {
          logger.warn({ err: err.message, propId: prop._id }, '[Jobs] Failed to send property expired notification');
        }
      }
    }
  }

  // 2. Send 5-day advance renewal reminder notices (Day 40 of 45-day period)
  const fiveDaysFromNow = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  const fourDaysFromNow = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);

  let impendingExpiringProperties: any[] = [];
  try {
    const impendingQuery = Property.find({
      status: 'available',
      expiresAt: { $gte: fourDaysFromNow, $lte: fiveDaysFromNow },
    });
    if (impendingQuery && typeof impendingQuery.populate === 'function') {
      impendingExpiringProperties = await impendingQuery.populate('owner', 'name email').catch(() => []);
    }
  } catch {
    // Non-fatal query error fallback
  }

  if (Array.isArray(impendingExpiringProperties) && impendingExpiringProperties.length > 0) {
    for (const prop of impendingExpiringProperties) {
      try {
        const owner = prop.owner as any;
        const ownerId = owner?._id ? owner._id.toString() : prop.owner?.toString();

        const daysRemaining = Math.max(1, Math.ceil((prop.expiresAt!.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
        const timeString = daysRemaining === 1 ? '24 hours' : `${daysRemaining} days`;

        if (owner && owner.email) {
          const emailData = getPropertyExpiringAlertEmail({
            ownerName: owner.name,
            propertyTitle: prop.title,
            propertyId: prop._id?.toString() || '',
            daysRemaining,
            expirationDate: prop.expiresAt!,
          });

          await sendEmail({
            to: owner.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
          reminderCount++;
        }

        if (ownerId) {
          NotificationService.createNotification(ownerId, {
            title: 'Property Listing Expiring Soon',
            message: `Hey, the listing "${prop.title}" is expiring in ${timeString}. Relist or renew now to keep it active.`,
            type: 'property_update',
            link: `/dashboard/listings`,
          }).catch(() => {});
        }
      } catch (err: any) {
        logger.warn({ err: err.message, propId: prop._id }, '[Jobs] Failed to send property reminder notice');
      }
    }
  }

  return { expiredCount, reminderCount };
};
