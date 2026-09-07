import {
  FailedNotification,
  NotificationChannel,
} from './failed-notification.model';
import { logger } from '../../config/logger.config';
import sgMail from '@sendgrid/mail';
import twilio from 'twilio';
import { config } from '../../config/env.config';
import { FCMService } from '../../services/fcm.service';

export interface EnqueueFailedNotificationOptions {
  channel: NotificationChannel;
  recipient: string;
  payload: Record<string, any>;
  error?: string;
  maxAttempts?: number;
}

export class FailedNotificationService {
  /**
   * Enqueues an undelivered notification to be retried by the background scheduler.
   */
  static async enqueue(options: EnqueueFailedNotificationOptions): Promise<void> {
    try {
      // 1 minute backoff for first retry
      const nextRetryAt = new Date(Date.now() + 60 * 1000);

      await FailedNotification.create({
        channel: options.channel,
        recipient: options.recipient,
        payload: options.payload,
        attempts: 1,
        maxAttempts: options.maxAttempts || 3,
        nextRetryAt,
        status: 'pending',
        lastError: options.error || 'Initial delivery failed',
      });

      logger.info(
        { channel: options.channel, recipient: options.recipient },
        '[FailedNotification] Queued notification for background retry'
      );
    } catch (err: any) {
      logger.error(
        { err: err.message, channel: options.channel, recipient: options.recipient },
        '[FailedNotification] Failed to record failed notification in database'
      );
    }
  }

  /**
   * Processes all pending notifications whose retry timestamp has arrived.
   */
  static async processRetries(batchSize: number = 50): Promise<{ processed: number; delivered: number; failed: number }> {
    const now = new Date();
    const pendingItems = await FailedNotification.find({
      status: 'pending',
      nextRetryAt: { $lte: now },
    })
      .limit(batchSize)
      .exec();

    let delivered = 0;
    let failed = 0;

    for (const item of pendingItems) {
      item.status = 'processing';
      await item.save();

      let success = false;
      let errorMsg = '';

      try {
        if (item.channel === 'email') {
          const fromEmail = config.email.sendgrid.fromEmail || 'noreply@realitysnap.com';
          const fromName = config.email.sendgrid.fromName || 'Reality Snap';
          const apiKey = config.email.sendgrid.apiKey;

          if (apiKey && !apiKey.startsWith('SG.your_') && apiKey !== 'SG.placeholder') {
            sgMail.setApiKey(apiKey);
            await sgMail.send({
              to: item.recipient,
              from: { email: fromEmail, name: fromName },
              subject: item.payload.subject || 'Notification — Reality Snap',
              text: item.payload.text || '',
              html: item.payload.html,
            });
            success = true;
          } else {
            // In dev mode without real keys, consider it delivered after logging
            logger.info({ to: item.recipient }, '[Email Retry] Mock delivered (dev/test mode)');
            success = true;
          }
        } else if (item.channel === 'sms') {
          const { accountSid, authToken, phoneNumber } = config.sms.twilio;
          if (accountSid && authToken && phoneNumber && !accountSid.startsWith('your_')) {
            const client = twilio(accountSid, authToken);
            await client.messages.create({
              body: item.payload.body,
              from: phoneNumber,
              to: item.recipient,
            });
            success = true;
          } else {
            logger.info({ to: item.recipient }, '[SMS Retry] Mock delivered (dev/test mode)');
            success = true;
          }
        } else if (item.channel === 'push') {
          const tokens = item.recipient.split(',').filter(Boolean);
          if (tokens.length > 0) {
            success = await FCMService.sendPushNotification({
              tokens,
              title: item.payload.title || 'Reality Snap Alert',
              body: item.payload.body || '',
              data: item.payload.data,
            });
          } else {
            success = true;
          }
        }
      } catch (err: any) {
        success = false;
        errorMsg = err.message || 'Retry delivery failed';
      }

      if (success) {
        item.status = 'delivered';
        item.lastError = undefined;
        delivered++;
      } else {
        item.attempts += 1;
        item.lastError = errorMsg;
        if (item.attempts >= item.maxAttempts) {
          item.status = 'exhausted';
          logger.warn(
            { id: item._id, channel: item.channel, recipient: item.recipient },
            '[FailedNotification] Max retry attempts reached — marked exhausted'
          );
        } else {
          item.status = 'pending';
          // Exponential backoff: 5m, 15m, 30m
          const delayMinutes = Math.pow(2, item.attempts) * 2.5;
          item.nextRetryAt = new Date(Date.now() + delayMinutes * 60 * 1000);
        }
        failed++;
      }

      await item.save();
    }

    return { processed: pendingItems.length, delivered, failed };
  }
}
