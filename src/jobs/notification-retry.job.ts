import { FailedNotificationService } from '../modules/notification/failed-notification.service';
import { logger } from '../config/logger.config';

/**
 * Retries failed notification deliveries (email, SMS, push) with exponential backoff.
 */
export const retryFailedNotifications = async (): Promise<void> => {
  try {
    const result = await FailedNotificationService.processRetries(50);
    if (result.processed > 0) {
      logger.info(
        result,
        '[Jobs] Notification retries processed'
      );
    }
  } catch (error: any) {
    logger.error({ err: error.message }, '[Jobs] Failed to run notification retry job');
  }
};
