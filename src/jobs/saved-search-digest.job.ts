import { SavedSearch } from '../modules/search/saved-search.model';
import { Property } from '../modules/property/property.model';
import { User } from '../modules/user/user.model';
import { sendEmail } from '../utils/email.service';
import { getSavedSearchMatchesEmail } from '../utils/email-templates';
import { logger } from '../config/logger.config';

/**
 * Batches newly listed properties from the last 24 hours and dispatches
 * personalized daily match digest emails to saved-search subscribers.
 */
export const dispatchSavedSearchDigests = async (): Promise<void> => {
  try {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const dailySearches = await SavedSearch.find({
      frequency: 'daily',
      notifyEmail: true,
    });

    let emailsSent = 0;

    for (const search of dailySearches) {
      const filters = search.filters || {};
      const query: Record<string, any> = {
        status: 'available',
        createdAt: { $gte: twentyFourHoursAgo },
        owner: { $ne: search.user },
      };

      if (filters.city && filters.city.trim()) {
        query['address.city'] = new RegExp(filters.city.trim(), 'i');
      }
      if (filters.locality && filters.locality.trim()) {
        query['address.locality'] = new RegExp(filters.locality.trim(), 'i');
      }
      if (filters.listingType) {
        query.listingType = filters.listingType;
      }
      if (filters.propertyType) {
        query.propertyType = filters.propertyType;
      }
      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        query.price = {};
        if (filters.minPrice !== undefined) query.price.$gte = Number(filters.minPrice);
        if (filters.maxPrice !== undefined) query.price.$lte = Number(filters.maxPrice);
      }

      const matchingProperties = await Property.find(query)
        .limit(5)
        .select('_id title price address media')
        .lean();

      if (matchingProperties.length > 0) {
        try {
          const user = await User.findById(search.user).select('name email');
          if (user?.email) {
            const emailData = getSavedSearchMatchesEmail({
              recipientName: user.name,
              searchTitle: search.title,
              properties: matchingProperties.map((p) => ({
                id: p._id.toString(),
                title: p.title,
                price: p.price,
                location: `${p.address.locality}, ${p.address.city}`,
                imageUrl: p.media?.[0]?.url,
              })),
            });

            await sendEmail({
              to: user.email,
              subject: emailData.subject,
              text: emailData.text,
              html: emailData.html,
            });

            emailsSent++;
          }
        } catch (err: any) {
          logger.warn({ err: err.message, searchId: search._id }, '[Jobs] Failed to send saved search digest email');
        }
      }
    }

    if (emailsSent > 0) {
      logger.info({ emailsSent }, '[Jobs] Daily saved-search digest emails dispatched');
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run saved search digest job');
  }
};
