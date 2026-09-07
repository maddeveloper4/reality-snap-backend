import twilio from 'twilio';
import { config } from '../config/env.config';
import { logger } from '../config/logger.config';

let twilioClient: ReturnType<typeof twilio> | null = null;

const getClient = (): ReturnType<typeof twilio> | null => {
  const { accountSid, authToken } = config.sms.twilio;
  if (!accountSid || !authToken || accountSid.startsWith('your_')) return null;
  if (!twilioClient) {
    twilioClient = twilio(accountSid, authToken);
  }
  return twilioClient;
};

/**
 * Sends an SMS message via Twilio.
 * Falls back to logger in development/test or if credentials are not configured.
 */
export const sendSms = async (to: string, body: string): Promise<void> => {
  const client = getClient();

  if (!client || !config.sms.twilio.phoneNumber) {
    logger.info({ to, body }, '[SMS] Twilio not configured — message logged (dev/test mode)');
    return;
  }

  try {
    await client.messages.create({
      body,
      from: config.sms.twilio.phoneNumber,
      to,
    });
    logger.info({ to }, '[SMS] Message sent via Twilio');
  } catch (error: any) {
    logger.error({ err: error.message, to }, '[SMS] Failed to send Twilio message — enqueuing retry');
    import('../modules/notification/failed-notification.service')
      .then(({ FailedNotificationService }) => {
        FailedNotificationService.enqueue({
          channel: 'sms',
          recipient: to,
          payload: { body },
          error: error.message,
        }).catch(() => {});
      })
      .catch(() => {});
  }
};
