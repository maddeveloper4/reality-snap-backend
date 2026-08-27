import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface PaymentReceiptInvoiceEmailOptions {
  recipientName?: string;
  invoiceNumber: string;
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  amount: number;
  discountAmount?: number;
  couponCode?: string;
  transactionId: string;
  gateway: string;
  paymentDate?: Date;
  gstBreakdown?: {
    baseAmount: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
  };
}

export interface ListingTierUpgradedEmailOptions {
  ownerName?: string;
  propertyTitle: string;
  propertyId: string;
  tier: 'featured' | 'premium';
  durationDays?: number;
  propertyUrl?: string;
}

export interface SubscriptionExpiringAlertEmailOptions {
  subscriberName?: string;
  planName: string;
  daysRemaining: number;
  expirationDate: Date;
  renewalUrl?: string;
}

/**
 * Generates official GST Tax Invoice and Payment Receipt Email
 */
export function getPaymentReceiptInvoiceEmail(options: PaymentReceiptInvoiceEmailOptions): RenderedEmail {
  const name = options.recipientName ? escapeHtml(options.recipientName) : 'Valued Subscriber';
  const invoiceNo = escapeHtml(options.invoiceNumber);
  const planDisplay = `${options.planName.toUpperCase()} Plan (${options.billingCycle})`;
  const totalFormatted = `₹${options.amount.toLocaleString('en-IN')}`;
  const baseFormatted = options.gstBreakdown ? `₹${options.gstBreakdown.baseAmount.toLocaleString('en-IN')}` : totalFormatted;
  const dateDisplay = (options.paymentDate || new Date()).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const subject = `Payment Receipt & Tax Invoice [${options.invoiceNumber}] — Reality Snap`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const invoiceUrl = `${clientUrl}/dashboard/subscriptions`;

  const content = `
    <!-- Invoice Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        ✓ Payment Confirmed
      </span>
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px; margin-left: 6px;">
        Tax Invoice
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Payment Receipt & GST Tax Invoice
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for your business! Your payment for <strong>${planDisplay}</strong> has been successfully processed.
    </p>

    <!-- Invoice Summary Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Invoice Reference:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46; font-weight: 700; text-align: right;">${invoiceNo}</td>
            </tr>
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Payment Date:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46; text-align: right;">${dateDisplay}</td>
            </tr>
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Transaction ID:</td>
              <td style="padding-bottom: 8px; font-size: 12px; color: #626a78; font-family: monospace; text-align: right;">${escapeHtml(options.transactionId)}</td>
            </tr>
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Payment Gateway:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46; text-align: right; text-transform: uppercase;">${escapeHtml(options.gateway)}</td>
            </tr>
            <tr style="border-top: 1px solid #e6e9ed;">
              <td style="padding-top: 12px; padding-bottom: 4px; font-size: 13px; color: #626a78;">Base Amount (SAC 998314):</td>
              <td style="padding-top: 12px; padding-bottom: 4px; font-size: 14px; color: #0a1f46; text-align: right;">${baseFormatted}</td>
            </tr>
            ${options.gstBreakdown ? `
            <tr>
              <td style="padding-bottom: 4px; font-size: 13px; color: #626a78;">CGST (9%) + SGST (9%):</td>
              <td style="padding-bottom: 4px; font-size: 14px; color: #0a1f46; text-align: right;">₹${options.gstBreakdown.totalTax.toLocaleString('en-IN')}</td>
            </tr>` : ''}
            ${options.discountAmount ? `
            <tr>
              <td style="padding-bottom: 4px; font-size: 13px; color: #0e9a00;">Discount (${options.couponCode || 'Promo'}):</td>
              <td style="padding-bottom: 4px; font-size: 14px; color: #0e9a00; text-align: right;">-₹${options.discountAmount.toLocaleString('en-IN')}</td>
            </tr>` : ''}
            <tr>
              <td style="padding-top: 10px; font-size: 15px; font-weight: 700; color: #0a1f46; border-top: 2px solid #e6e9ed;">Total Paid (Incl. GST):</td>
              <td style="padding-top: 10px; font-size: 20px; font-weight: 800; color: #0e9a00; text-align: right; border-top: 2px solid #e6e9ed;">${totalFormatted}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${invoiceUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Manage Subscriptions & Invoices →
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 12px; color: #a9afba; text-align: center; line-height: 1.4;">
      Reality Snap Technologies Pvt Ltd • GSTIN: 36AAACR1234F1Z5 • Hyderabad, Telangana
    </p>
  `;

  const html = renderBaseLayout({
    title: `Tax Invoice [${options.invoiceNumber}]`,
    preheader: `Payment receipt for ${planDisplay}: ${totalFormatted} (Invoice: ${options.invoiceNumber})`,
    content,
  });

  const text = `Hello ${options.recipientName || 'Subscriber'},\n\nPayment Receipt & Tax Invoice [${options.invoiceNumber}]\nPlan: ${planDisplay}\nTotal Paid: ${totalFormatted}\nTransaction ID: ${options.transactionId}\nDate: ${dateDisplay}\n\nView invoice: ${invoiceUrl}`;

  return { subject, html, text };
}

/**
 * Generates email when a property listing is upgraded to Featured/Premium
 */
export function getListingTierUpgradedEmail(options: ListingTierUpgradedEmailOptions): RenderedEmail {
  const name = options.ownerName ? escapeHtml(options.ownerName) : 'Property Owner';
  const title = escapeHtml(options.propertyTitle);
  const tierName = options.tier === 'premium' ? 'Platinum Spotlight' : 'Featured Listing';
  const subject = `⭐ Upgraded: "${options.propertyTitle}" is now a ${tierName}!`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const propertyUrl = options.propertyUrl || `${clientUrl}/properties/${options.propertyId}`;

  const content = `
    <!-- Tier Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #ffd789; padding: 4px 10px; border-radius: 6px;">
        ⭐ ${tierName}
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Listing Upgrade Activated!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Your property listing <strong>"${title}"</strong> has been successfully upgraded to <strong>${tierName}</strong> status.
    </p>

    <!-- Benefits Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #0a6200; text-transform: uppercase; margin-bottom: 10px;">
            Active Boost Features:
          </div>
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Pinned to Top of Search & Category Results
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Highlighted Golden Badge & Animated Border
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Direct Lead Priority & Instant SMS routing
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${propertyUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            View Upgraded Listing →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Listing Upgrade Activated',
    preheader: `"${options.propertyTitle}" is now upgraded to ${tierName} on Reality Snap.`,
    content,
  });

  const text = `Hello ${options.ownerName || 'Property Owner'},\n\nYour listing "${options.propertyTitle}" is now upgraded to ${tierName}!\n\nView listing: ${propertyUrl}`;

  return { subject, html, text };
}

/**
 * Generates email warning subscriber of upcoming subscription expiration
 */
export function getSubscriptionExpiringAlertEmail(options: SubscriptionExpiringAlertEmailOptions): RenderedEmail {
  const name = options.subscriberName ? escapeHtml(options.subscriberName) : 'Valued Subscriber';
  const plan = escapeHtml(options.planName.toUpperCase());
  const expiryDate = options.expirationDate.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const subject = `Urgent: Your Reality Snap ${plan} Subscription Expiring in ${options.daysRemaining} Days`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const renewalUrl = options.renewalUrl || `${clientUrl}/pricing`;

  const content = `
    <!-- Expiry Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #e5391a; background-color: #ffebe6; padding: 4px 10px; border-radius: 6px;">
        ⚠️ Subscription Expiring Soon
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Keep Your Verified Listings Active
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Your <strong>${plan}</strong> subscription is scheduled to expire on <strong>${expiryDate}</strong> (${options.daysRemaining} days remaining).
    </p>

    <!-- Retention Warning -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff6f3; border-left: 4px solid #ff5328; border-radius: 0 10px 10px 0; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #e5391a; margin-bottom: 6px;">
            Avoid service interruptions:
          </div>
          <div style="font-size: 14px; color: #3c475b; line-height: 1.5;">
            Renewing now ensures your featured listings remain pinned, buyer inquiries flow directly to your CRM, and verified badges remain active.
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${renewalUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Renew Subscription Now →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Subscription Expiring Soon',
    preheader: `Your ${plan} plan expires on ${expiryDate}. Renew to keep listings active.`,
    content,
  });

  const text = `Hello ${options.subscriberName || 'Subscriber'},\n\nYour Reality Snap ${plan} plan expires in ${options.daysRemaining} days on ${expiryDate}.\n\nRenew now: ${renewalUrl}`;

  return { subject, html, text };
}
