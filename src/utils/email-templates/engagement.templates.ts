import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface NewReviewReceivedEmailOptions {
  recipientName?: string;
  reviewerName: string;
  rating: number;
  reviewTitle?: string;
  comment: string;
  targetType: 'property' | 'project' | 'builder' | 'vendor' | 'agent';
  targetName: string;
  reviewId?: string;
}

export interface VendorInquiryEmailOptions {
  vendorName?: string;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  serviceCategory: string;
  projectBudget?: string;
  message?: string;
  locality?: string;
}

/**
 * Generates email when a new customer review is published
 */
export function getNewReviewReceivedEmail(options: NewReviewReceivedEmailOptions): RenderedEmail {
  const name = options.recipientName ? escapeHtml(options.recipientName) : 'Partner';
  const reviewer = escapeHtml(options.reviewerName);
  const target = escapeHtml(options.targetName);
  const stars = '★'.repeat(Math.max(1, Math.min(5, Math.round(options.rating)))) + '☆'.repeat(5 - Math.max(1, Math.min(5, Math.round(options.rating))));
  const comment = escapeHtml(options.comment);
  const subject = `⭐ New ${options.rating}-Star Review Received for "${options.targetName}"`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const reviewsUrl = `${clientUrl}/dashboard/reviews`;

  const content = `
    <!-- Review Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #ffd789; padding: 4px 10px; border-radius: 6px;">
        ⭐ Customer Review
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      You've Received a New Review!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      <strong>${reviewer}</strong> just posted a review for <strong>"${target}"</strong>:
    </p>

    <!-- Review Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 22px; color: #f0a500; letter-spacing: 2px; margin-bottom: 8px;">
            ${stars} <span style="font-size: 14px; font-weight: 700; color: #0a1f46;">(${options.rating}/5)</span>
          </div>
          ${options.reviewTitle ? `<div style="font-size: 15px; font-weight: 700; color: #0a1f46; margin-bottom: 6px;">"${escapeHtml(options.reviewTitle)}"</div>` : ''}
          <div style="font-size: 14px; color: #3c475b; line-height: 1.6; font-style: italic;">
            "${comment}"
          </div>
          <div style="font-size: 12px; color: #626a78; margin-top: 10px; font-weight: 600;">
            — ${reviewer}
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${reviewsUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Reply to Review on Dashboard →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'New Customer Review',
    preheader: `${options.reviewerName} left a ${options.rating}-star review for "${options.targetName}".`,
    content,
  });

  const text = `Hello ${options.recipientName || 'Partner'},\n\nNew ${options.rating}-star review from ${options.reviewerName} for "${options.targetName}":\n"${options.comment}"\n\nReply to review: ${reviewsUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Vendors when receiving direct service inquiries
 */
export function getVendorInquiryEmail(options: VendorInquiryEmailOptions): RenderedEmail {
  const name = options.vendorName ? escapeHtml(options.vendorName) : 'Partner Vendor';
  const clientName = escapeHtml(options.clientName);
  const category = escapeHtml(options.serviceCategory.toUpperCase());
  const message = options.message ? escapeHtml(options.message) : 'Requesting service quotation and availability.';
  const subject = `🛠️ New Service Request: ${options.serviceCategory} from ${options.clientName}`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const dashboardUrl = `${clientUrl}/dashboard`;

  const content = `
    <!-- Category Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        🛠️ ${category}
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      New Client Service Inquiry!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      A homeowner on Reality Snap has submitted a direct service request:
    </p>

    <!-- Client Request Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; width: 130px; font-weight: 600;">Client Name:</td>
              <td style="padding-bottom: 8px; font-size: 15px; color: #0a1f46; font-weight: 700;">${clientName}</td>
            </tr>
            ${options.clientPhone ? `<tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Phone:</td>
              <td style="padding-bottom: 8px; font-size: 15px; color: #0e9a00; font-weight: 700;">${escapeHtml(options.clientPhone)}</td>
            </tr>` : ''}
            ${options.clientEmail ? `<tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Email:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46;">${escapeHtml(options.clientEmail)}</td>
            </tr>` : ''}
            ${options.locality ? `<tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Location:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46;">${escapeHtml(options.locality)}</td>
            </tr>` : ''}
            ${options.projectBudget ? `<tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Approx. Budget:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46; font-weight: 600;">${escapeHtml(options.projectBudget)}</td>
            </tr>` : ''}
            <tr>
              <td style="padding-top: 8px; font-size: 13px; color: #626a78; font-weight: 600; vertical-align: top;">Details:</td>
              <td style="padding-top: 8px; font-size: 14px; color: #3c475b; font-style: italic;">"${message}"</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${dashboardUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Open Vendor Workspace →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'New Service Inquiry',
    preheader: `New ${options.serviceCategory} inquiry from ${options.clientName}.`,
    content,
  });

  const text = `Hello ${options.vendorName || 'Vendor'},\n\nNew service inquiry from ${options.clientName} (${options.serviceCategory}):\nPhone: ${options.clientPhone || 'N/A'}\nMessage: "${options.message || 'Details requested'}"\n\nDashboard: ${dashboardUrl}`;

  return { subject, html, text };
}
