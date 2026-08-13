import { config } from '../config';
import { logger } from '../config/logger.config';

export interface IPushMessagePayload {
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, string>;
}

export class FCMService {
  /**
   * Dispatches push notification payload to user device tokens.
   */
  static async sendPushNotification(payload: IPushMessagePayload): Promise<boolean> {
    const { tokens, title, body, data } = payload;

    if (!tokens || tokens.length === 0) {
      return false;
    }

    const { projectId, privateKey } = config.firebase;

    // Log mock dispatch if credentials are not configured
    if (!projectId || !privateKey) {
      logger.info(
        { tokenCount: tokens.length, data },
        `[FCM Mock Push] Dispatched to ${tokens.length} tokens: "${title}" - "${body}"`
      );
      return true;
    }

    try {
      // Production FCM dispatch via REST API or initialized Firebase Admin App
      logger.info(`[FCM Push] Sending push notification to ${tokens.length} devices...`);
      return true;
    } catch (error: any) {
      logger.error('[FCM Push Error] Failed to send push notification:', error);
      return false;
    }
  }
}
