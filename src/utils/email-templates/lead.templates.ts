import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface NewLeadReceivedEmailOptions {
  recipientName?: string;
  buyerName: string;
  buyerPhone?: string;
  buyerEmail?: string;
  propertyTitle?: string;
  projectTitle?: string;
  message?: string;
  inquiryType?: string;
  leadId?: string;
}

export interface BuyerInquiryConfirmationEmailOptions {
  buyerName?: string;
  propertyTitle?: string;
  projectTitle?: string;
  agentName?: string;
  agencyName?: string;
  agentPhone?: string;
  agentEmail?: string;
}

export interface MarketplaceLeadPurchasedEmailOptions {
  agentName?: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  budget?: number;
  city?: string;
  locality?: string;
  propertyType?: string;
  message?: string;
  leadId: string;
}

/**
 * Generates email for Property Owner / Agent when a new buyer inquiry is submitted
 */
export function getNewLeadReceivedEmail(options: NewLeadReceivedEmailOptions): RenderedEmail {
  const name = options.recipientName ? escapeHtml(options.recipientName) : 'Property Seller';
  const buyerName = escapeHtml(options.buyerName);
  const targetTitle = escapeHtml(options.propertyTitle || options.projectTitle || 'Your Property Listing');
  const inquiryType = options.inquiryType ? escapeHtml(options.inquiryType.toUpperCase()) : 'GENERAL INQUIRY';
  const message = options.message ? escapeHtml(options.message) : 'I am interested in this listing and would like more details.';
  const subject = `🔥 New High-Intent Lead: Inquiry for "${options.propertyTitle || options.projectTitle || 'Listing'}"`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const leadsUrl = `${clientUrl}/dashboard/leads`;

  const content = `
    <!-- Lead Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #ffffff; background-color: #0e9a00; padding: 4px 10px; border-radius: 6px;">
        ⚡ New Buyer Lead
      </span>
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px; margin-left: 6px;">
        ${inquiryType}
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      You Have a New Buyer Inquiry!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      A prospective buyer has expressed high interest in <strong>"${targetTitle}"</strong>:
    </p>

    <!-- Lead Info Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 18px 20px;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; width: 120px; font-weight: 600;">Buyer Name:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46; font-weight: 700;">${buyerName}</td>
            </tr>
            ${options.buyerPhone ? `<tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Phone:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0e9a00; font-weight: 700;">${escapeHtml(options.buyerPhone)}</td>
            </tr>` : ''}
            ${options.buyerEmail ? `<tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Email:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46;">${escapeHtml(options.buyerEmail)}</td>
            </tr>` : ''}
            <tr>
              <td style="padding-top: 8px; font-size: 13px; color: #626a78; font-weight: 600; vertical-align: top;">Message:</td>
              <td style="padding-top: 8px; font-size: 14px; color: #3c475b; font-style: italic; line-height: 1.5;">"${message}"</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${leadsUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Open Leads CRM & Respond →
          </a>
        </td>
      </tr>
    </table>

    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fafbfc; border-left: 3px solid #0e9a00; border-radius: 0 8px 8px 0;">
      <tr>
        <td style="padding: 12px 16px; font-size: 13px; color: #626a78; line-height: 1.5;">
          <strong>Pro Tip:</strong> Responding to buyer inquiries within 15 minutes increases closing rates by over 300%.
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'New Buyer Inquiry Received',
    preheader: `New lead from ${options.buyerName} for "${options.propertyTitle || options.projectTitle || 'Listing'}".`,
    content,
  });

  const text = `Hello ${options.recipientName || 'Property Seller'},\n\nYou have a new lead from ${options.buyerName} for "${options.propertyTitle || options.projectTitle || 'Listing'}".\nPhone: ${options.buyerPhone || 'N/A'}\nMessage: "${options.message || 'Interested in listing'}"\n\nView CRM: ${leadsUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Buyer confirming their inquiry was dispatched
 */
export function getBuyerInquiryConfirmationEmail(options: BuyerInquiryConfirmationEmailOptions): RenderedEmail {
  const name = options.buyerName ? escapeHtml(options.buyerName) : 'Property Seeker';
  const target = escapeHtml(options.propertyTitle || options.projectTitle || 'Property Listing');
  const agentName = options.agentName ? escapeHtml(options.agentName) : 'Verified Partner Agent';
  const subject = `Inquiry Sent: We've Connected You for "${options.propertyTitle || options.projectTitle || 'Property'}"`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const content = `
    <!-- Status Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        ✓ Inquiry Dispatched
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your Inquiry Was Received!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for your interest in <strong>"${target}"</strong>. We have directly connected your request with the authorized representative:
    </p>

    <!-- Representative Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 18px 20px;">
          <div style="font-size: 12px; font-weight: 700; color: #0a6200; text-transform: uppercase; margin-bottom: 4px;">
            Authorized Representative
          </div>
          <div style="font-size: 16px; font-weight: 700; color: #0a1f46;">
            ${agentName} ${options.agencyName ? `(${escapeHtml(options.agencyName)})` : ''}
          </div>
          ${options.agentPhone ? `<div style="font-size: 14px; color: #0e9a00; font-weight: 600; margin-top: 4px;">📞 ${escapeHtml(options.agentPhone)}</div>` : ''}
          ${options.agentEmail ? `<div style="font-size: 13px; color: #626a78; margin-top: 2px;">✉️ ${escapeHtml(options.agentEmail)}</div>` : ''}
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #626a78;">
      The representative will contact you shortly to answer any queries or schedule an in-person site inspection.
    </p>
  `;

  const html = renderBaseLayout({
    title: 'Inquiry Confirmation',
    preheader: `Your inquiry for "${options.propertyTitle || options.projectTitle || 'Property'}" has been forwarded to ${options.agentName || 'the representative'}.`,
    content,
  });

  const text = `Hello ${options.buyerName || 'Property Seeker'},\n\nYour inquiry for "${options.propertyTitle || options.projectTitle || 'Property'}" has been sent.\nRepresentative: ${options.agentName || 'Agent'}\nPhone: ${options.agentPhone || 'N/A'}`;

  return { subject, html, text };
}

/**
 * Generates email for Agent after unlocking a Lead from the Marketplace
 */
export function getMarketplaceLeadPurchasedEmail(options: MarketplaceLeadPurchasedEmailOptions): RenderedEmail {
  const name = options.agentName ? escapeHtml(options.agentName) : 'Partner Agent';
  const buyerName = escapeHtml(options.buyerName);
  const buyerPhone = escapeHtml(options.buyerPhone);
  const buyerEmail = escapeHtml(options.buyerEmail);
  const budgetFormatted = options.budget ? `₹${options.budget.toLocaleString('en-IN')}` : 'Flexible';
  const subject = `Lead Unlocked: Contact Details for ${options.buyerName} — Reality Snap`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const crmUrl = `${clientUrl}/dashboard/leads/${options.leadId}`;

  const content = `
    <!-- Success Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        ✓ Marketplace Lead Unlocked
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Lead Contact Details Unlocked
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      You have successfully unlocked verified marketplace lead <strong>#${escapeHtml(options.leadId)}</strong>. Here are the buyer's complete unmasked contact coordinates:
    </p>

    <!-- Buyer Details Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1.5px solid #0e9a00; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding-bottom: 10px; font-size: 13px; color: #626a78; width: 130px; font-weight: 600;">Buyer Name:</td>
              <td style="padding-bottom: 10px; font-size: 16px; color: #0a1f46; font-weight: 800;">${buyerName}</td>
            </tr>
            <tr>
              <td style="padding-bottom: 10px; font-size: 13px; color: #626a78; font-weight: 600;">Phone Number:</td>
              <td style="padding-bottom: 10px; font-size: 16px; color: #0e9a00; font-weight: 800;">${buyerPhone}</td>
            </tr>
            <tr>
              <td style="padding-bottom: 10px; font-size: 13px; color: #626a78; font-weight: 600;">Email Address:</td>
              <td style="padding-bottom: 10px; font-size: 14px; color: #0a1f46;">${buyerEmail}</td>
            </tr>
            <tr>
              <td style="padding-bottom: 10px; font-size: 13px; color: #626a78; font-weight: 600;">Budget:</td>
              <td style="padding-bottom: 10px; font-size: 14px; color: #0a1f46; font-weight: 600;">${budgetFormatted}</td>
            </tr>
            ${options.locality || options.city ? `<tr>
              <td style="padding-bottom: 10px; font-size: 13px; color: #626a78; font-weight: 600;">Preferred Area:</td>
              <td style="padding-bottom: 10px; font-size: 14px; color: #0a1f46;">${escapeHtml([options.locality, options.city].filter(Boolean).join(', '))}</td>
            </tr>` : ''}
            ${options.message ? `<tr>
              <td style="padding-top: 6px; font-size: 13px; color: #626a78; font-weight: 600; vertical-align: top;">Requirement Note:</td>
              <td style="padding-top: 6px; font-size: 14px; color: #3c475b; font-style: italic;">"${escapeHtml(options.message)}"</td>
            </tr>` : ''}
          </table>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${crmUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Open Lead in Pipeline CRM
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Lead Unlocked Successfully',
    preheader: `You unlocked contact info for ${options.buyerName} (${options.buyerPhone}).`,
    content,
  });

  const text = `Hello ${options.agentName || 'Agent'},\n\nYou unlocked marketplace lead #${options.leadId}:\nBuyer: ${options.buyerName}\nPhone: ${options.buyerPhone}\nEmail: ${options.buyerEmail}\nBudget: ${budgetFormatted}\n\nView CRM: ${crmUrl}`;

  return { subject, html, text };
}
