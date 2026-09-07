import { Lead } from '../modules/lead/lead.model';
import { Property } from '../modules/property/property.model';
import { NotificationService } from '../modules/notification/notification.service';
import { logger } from '../config/logger.config';

/**
 * Identifies leads that have remained in 'new' status without contact for > 24 hours
 * and sends proactive follow-up reminder alerts to the assigned agent or owner.
 */
export const checkUncontactedLeads = async (): Promise<void> => {
  try {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const staleLeads = await Lead.find({
      status: 'new',
      followupReminderSent: { $ne: true },
      createdAt: { $lte: twentyFourHoursAgo },
    }).limit(100);

    let remindersSent = 0;

    for (const lead of staleLeads) {
      try {
        let recipientId = lead.assignedTo?.toString();

        // If not directly assigned to an agent/user, look up property owner
        if (!recipientId && lead.property) {
          const prop = await Property.findById(lead.property).select('owner');
          if (prop?.owner) {
            recipientId = prop.owner.toString();
          }
        }

        if (recipientId) {
          await NotificationService.createNotification(recipientId, {
            title: 'Lead Follow-up Reminder',
            message: `Lead from ${lead.name} (${lead.phone}) has been waiting for more than 24 hours. Prompt follow-up increases conversion by 80%!`,
            type: 'lead',
          });
          remindersSent++;
        }

        lead.followupReminderSent = true;
        await lead.save();
      } catch (err: any) {
        logger.warn({ err: err.message, leadId: lead._id }, '[Jobs] Failed to send lead follow-up reminder');
      }
    }

    if (remindersSent > 0) {
      logger.info({ remindersSent }, '[Jobs] Stale lead follow-up reminders dispatched');
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run lead follow-up job');
  }
};
