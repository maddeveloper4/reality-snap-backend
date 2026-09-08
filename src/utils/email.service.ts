import sgMail from '@sendgrid/mail';
import { config } from '../config/env.config';
import { logger } from '../config/logger.config';
import { renderBaseLayout, escapeHtml } from './email-templates/base-layout.template';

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
 * Builds a fallback branded HTML string when only plain-text is provided
 */
const buildFallbackHtml = (subject: string, text: string): string => {
  const paragraphs = text
    .split(/\n\n+/)
    .map((block) => `<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');

  return renderBaseLayout({
    title: subject,
    content: paragraphs,
  });
};

/**
 * Sends a transactional email via SendGrid.
 * Falls back to logger in development/test or if credentials are not configured.
 */
export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  const ready = initSendGrid();
  const fromEmail = config.email.sendgrid.fromEmail || 'noreply@example.com';
  const fromName = config.email.sendgrid.fromName;
  const htmlContent = options.html ?? buildFallbackHtml(options.subject, options.text);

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
      html: htmlContent,
    });
    logger.info({ to: options.to, subject: options.subject }, '[Email] Email sent via SendGrid');
  } catch (error: any) {
    logger.error({ err: error.message, to: options.to }, '[Email] Failed to send email via SendGrid — enqueuing retry');
    // Enqueue for background retry
    import('../modules/notification/failed-notification.service')
      .then(({ FailedNotificationService }) => {
        FailedNotificationService.enqueue({
          channel: 'email',
          recipient: options.to,
          payload: { subject: options.subject, text: options.text, html: htmlContent },
          error: error.message,
        }).catch(() => {});
      })
      .catch(() => {});
  }
};

