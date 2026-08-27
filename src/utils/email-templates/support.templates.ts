import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface NewTicketEmailOptions {
  recipientName?: string;
  ticketId: string;
  subject: string;
  message: string;
  category?: string;
  priority?: string;
  ticketUrl?: string;
}

export interface TicketReplyEmailOptions {
  recipientName?: string;
  ticketId: string;
  subject: string;
  senderName?: string;
  replyMessage: string;
  ticketUrl?: string;
}

/**
 * Generates branded HTML and plain-text email when a support ticket is created
 */
export function getNewTicketReceivedEmail(options: NewTicketEmailOptions): RenderedEmail {
  const name = options.recipientName ? escapeHtml(options.recipientName) : 'Valued Customer';
  const ticketId = escapeHtml(options.ticketId);
  const ticketSubject = escapeHtml(options.subject);
  const summaryMessage = escapeHtml(options.message);
  const category = options.category ? escapeHtml(options.category.toUpperCase()) : 'GENERAL';
  const subject = `Support Ticket Received [${options.ticketId}]: ${options.subject}`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const ticketUrl = options.ticketUrl || `${clientUrl}/support/tickets/${options.ticketId}`;


  const content = `
    <!-- Ticket Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px;">
        Ticket #${ticketId}
      </span>
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px; margin-left: 6px;">
        ${category}
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      We've Received Your Support Request
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for contacting Reality Snap Support. Our dedicated customer success team is reviewing your ticket and will respond as soon as possible.
    </p>

    <!-- Ticket Summary Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <div style="font-size: 12px; font-weight: 700; color: #626a78; text-transform: uppercase; margin-bottom: 4px;">
            Subject
          </div>
          <div style="font-size: 15px; font-weight: 600; color: #0a1f46; margin-bottom: 12px;">
            ${ticketSubject}
          </div>
          <div style="font-size: 12px; font-weight: 700; color: #626a78; text-transform: uppercase; margin-bottom: 4px;">
            Message Summary
          </div>
          <div style="font-size: 14px; color: #3c475b; line-height: 1.5; font-style: italic; white-space: pre-wrap; background-color: #ffffff; border: 1px solid #e6e9ed; border-radius: 6px; padding: 12px 14px;">
            "${summaryMessage}"
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${ticketUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
            Track Ticket Status
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #626a78; line-height: 1.5;">
      You can add additional information or screenshots anytime by visiting your ticket link.
    </p>
  `;

  const html = renderBaseLayout({
    title: `Support Ticket Received [${options.ticketId}]`,
    preheader: `We have received your support request #${options.ticketId}: ${options.subject}`,
    content,
  });

  const text = `Hello ${options.recipientName || 'Customer'},\n\nWe have received your support request #${options.ticketId}.\nOur customer support team will review your ticket and reply shortly.\n\nSubject: ${options.subject}\nSummary:\n"${options.message}"\n\nTrack ticket: ${ticketUrl}`;

  return { subject, html, text };
}

/**
 * Generates branded HTML and plain-text email when a staff member responds to a ticket
 */
export function getTicketReplyEmail(options: TicketReplyEmailOptions): RenderedEmail {
  const name = options.recipientName ? escapeHtml(options.recipientName) : 'Valued Customer';
  const ticketId = escapeHtml(options.ticketId);
  const senderName = options.senderName ? escapeHtml(options.senderName) : 'Reality Snap Support Team';
  const replyMessage = escapeHtml(options.replyMessage);
  const subject = `Update on Support Ticket [${options.ticketId}]: ${options.subject}`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const ticketUrl = options.ticketUrl || `${clientUrl}/support/tickets/${options.ticketId}`;


  const content = `
    <!-- Ticket Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        New Reply on #${ticketId}
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Support Ticket Update
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      <strong>${senderName}</strong> has posted a response to your support ticket:
    </p>

    <!-- Reply Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border-left: 4px solid #0e9a00; border-radius: 0 10px 10px 0; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 18px 20px;">
          <div style="font-size: 12px; font-weight: 700; color: #0a6200; margin-bottom: 8px;">
            ${senderName} wrote:
          </div>
          <div style="font-size: 14px; color: #0a1f46; line-height: 1.6; white-space: pre-wrap;">
            ${replyMessage}
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${ticketUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
            View Ticket & Reply
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #626a78; line-height: 1.5;">
      You can reply directly to this ticket through your dashboard. Please do not reply directly to this automated email.
    </p>
  `;

  const html = renderBaseLayout({
    title: `Update on Support Ticket [${options.ticketId}]`,
    preheader: `${options.senderName || 'Support Team'} replied to your ticket #${options.ticketId}.`,
    content,
  });

  const text = `Hello ${options.recipientName || 'Customer'},\n\nA support team member (${options.senderName || 'Staff'}) has replied to your ticket #${options.ticketId}:\n\n"${options.replyMessage}"\n\nYou can view and reply to this ticket directly from your Reality Snap dashboard:\n${ticketUrl}`;

  return { subject, html, text };
}
