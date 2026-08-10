import sgMail from '@sendgrid/mail';
import { config } from '../config/env.config';
import { logger } from '../config/logger.config';

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

let isConfigured = false;

const initSendGrid = (): boolean => {
  const apiKey = config.email.sendgrid.apiKey;
  if (!apiKey || apiKey.startsWith('SG.your_') || apiKey === 'SG.placeholder') return false;
  if (!isConfigured) {
    sgMail.setApiKey(apiKey);
    isConfigured = true;
  }
  return true;
};

/**
 * Sends a transactional email via SendGrid.
 * Falls back to logger in development/test or if credentials are not configured.
 */
export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  const ready = initSendGrid();
  const fromEmail = config.email.sendgrid.fromEmail || 'noreply@example.com';
  const fromName = config.email.sendgrid.fromName;

  if (!ready) {
    logger.info(
      { to: options.to, subject: options.subject },
      '[Email] SendGrid not configured — email logged (dev/test mode)'
    );
    return;
  }

  try {
    await sgMail.send({
      to: options.to,
      from: { email: fromEmail, name: fromName },
      subject: options.subject,
      text: options.text,
      html: options.html ?? `<p>${options.text}</p>`,
    });
    logger.info({ to: options.to, subject: options.subject }, '[Email] Email sent via SendGrid');
  } catch (error: any) {
    logger.error({ err: error.message, to: options.to }, '[Email] Failed to send email via SendGrid');
    // Do not rethrow — email failure should not crash the auth flow
  }
};
