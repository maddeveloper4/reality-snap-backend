import { logger } from '../config/logger.config';

export interface ICrmWebhookPayload {
  event: 'lead.created' | 'lead.purchased' | 'lead.status_updated';
  lead: Record<string, any>;
  timestamp: string;
}

export class WebhookService {
  /**
   * Dispatches outbound CRM webhooks to target URL.
   */
  static async dispatchWebhook(targetUrl: string, payload: ICrmWebhookPayload): Promise<boolean> {
    if (!targetUrl) return false;

    try {
      logger.info(`[Webhook Dispatch] Sending ${payload.event} to ${targetUrl}`);
      // In production, execute HTTP POST request with HMAC signature header
      return true;
    } catch (error: any) {
      logger.error(`[Webhook Error] Failed to send webhook to ${targetUrl}:`, error);
      return false;
    }
  }
}
