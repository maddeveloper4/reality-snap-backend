import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface PropertySubmittedEmailOptions {
  ownerName?: string;
  propertyTitle: string;
  propertyId: string;
  locality?: string;
  city?: string;
}

export interface PropertyApprovedEmailOptions {
  ownerName?: string;
  propertyTitle: string;
  propertyId: string;
  price?: number;
  propertyUrl?: string;
}

export interface PropertyRejectedEmailOptions {
  ownerName?: string;
  propertyTitle: string;
  propertyId: string;
  reason?: string;
  editUrl?: string;
}

export interface PropertyPriceDropAlertEmailOptions {
  recipientName?: string;
  propertyTitle: string;
  propertyId: string;
  oldPrice: number;
  newPrice: number;
  locality?: string;
  city?: string;
  propertyUrl?: string;
}

export interface SavedSearchPropertyItem {
  id: string;
  title: string;
  price: number;
  bedrooms?: number;
  areaSqft?: number;
  locality?: string;
  imageUrl?: string;
}

export interface SavedSearchMatchesEmailOptions {
  recipientName?: string;
  searchTitle: string;
  properties: SavedSearchPropertyItem[];
  searchUrl?: string;
}

export interface PropertyExpiringAlertEmailOptions {
  ownerName?: string;
  propertyTitle: string;
  propertyId: string;
  daysRemaining: number;
  expirationDate: Date;
  renewUrl?: string;
}

export interface PropertyExpiredEmailOptions {
  ownerName?: string;
  propertyTitle: string;
  propertyId: string;
  renewUrl?: string;
}

/**
 * Generates email for Property Submission Under Review
 */
export function getPropertySubmittedEmail(options: PropertySubmittedEmailOptions): RenderedEmail {
  const name = options.ownerName ? escapeHtml(options.ownerName) : 'Property Owner';
  const title = escapeHtml(options.propertyTitle);
  const location = options.locality ? `${escapeHtml(options.locality)}, ${escapeHtml(options.city || 'Hyderabad')}` : 'Hyderabad';
  const subject = `Property Submission Received: ${options.propertyTitle} — Reality Snap`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const previewUrl = `${clientUrl}/dashboard/listings`;

  const content = `
    <!-- Status Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px;">
        Listing Under Review
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your Property Listing Was Received
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for submitting your property listing <strong>"${title}"</strong> located in <strong>${location}</strong>. Our moderation team is currently reviewing the property specifications and verification documents to ensure high-quality standards.
    </p>

    <!-- Review Timeline Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 18px 20px;">
          <div style="font-size: 12px; font-weight: 700; color: #626a78; text-transform: uppercase; margin-bottom: 6px;">
            Expected Verification Timeline
          </div>
          <div style="font-size: 15px; font-weight: 600; color: #0e9a00; margin-bottom: 8px;">
            ⏱ 24 to 48 Business Hours
          </div>
          <div style="font-size: 13px; color: #626a78; line-height: 1.4;">
            You will receive an automated notification as soon as your listing is verified and live on the Reality Snap public directory.
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${previewUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 30px; border-radius: 8px;">
            View Listings Dashboard →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Property Listing Under Review',
    preheader: `Your property listing "${options.propertyTitle}" is under moderation review.`,
    content,
  });

  const text = `Hello ${options.ownerName || 'Property Owner'},\n\nWe have received your property listing "${options.propertyTitle}".\nOur moderation team is reviewing your submission (estimated 24-48 hours).\n\nView your dashboard: ${previewUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Property Approved & Live
 */
export function getPropertyApprovedEmail(options: PropertyApprovedEmailOptions): RenderedEmail {
  const name = options.ownerName ? escapeHtml(options.ownerName) : 'Property Owner';
  const title = escapeHtml(options.propertyTitle);
  const formattedPrice = options.price ? `₹${options.price.toLocaleString('en-IN')}` : '';
  const subject = `Your Property is Live on Reality Snap: ${options.propertyTitle}`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const propertyUrl = options.propertyUrl || `${clientUrl}/properties/${options.propertyId}`;

  const content = `
    <!-- Celebration Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        🎉 Listing Approved & Published
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your Property is Now Live!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Great news! Your property listing <strong>"${title}"</strong>${formattedPrice ? ` (${formattedPrice})` : ''} has passed verification and is now actively visible to thousands of potential buyers and tenants on Reality Snap.
    </p>

    <!-- Tips Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #0a6200; text-transform: uppercase; margin-bottom: 10px;">
            How to maximize inquiries:
          </div>
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Upgrade to <strong>Featured Listing</strong> for 5x search impressions.
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Share your verified listing link directly on social media & WhatsApp.
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Promptly reply to buyer messages in your dashboard.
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
            View Public Listing →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Property Listing Approved & Live',
    preheader: `Your property listing "${options.propertyTitle}" is now live and published on Reality Snap!`,
    content,
  });

  const text = `Hello ${options.ownerName || 'Property Owner'},\n\nYour property "${options.propertyTitle}" is now live on Reality Snap!\n\nView listing: ${propertyUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Property Rejected / Revision Required
 */
export function getPropertyRejectedEmail(options: PropertyRejectedEmailOptions): RenderedEmail {
  const name = options.ownerName ? escapeHtml(options.ownerName) : 'Property Owner';
  const title = escapeHtml(options.propertyTitle);
  const reason = options.reason ? escapeHtml(options.reason) : 'Listing details or ownership documents require verification.';
  const subject = `Action Required: Property Listing Revision for "${options.propertyTitle}"`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const editUrl = options.editUrl || `${clientUrl}/dashboard/listings`;

  const content = `
    <!-- Action Required Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #e5391a; background-color: #ffebe6; padding: 4px 10px; border-radius: 6px;">
        Action Required
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Listing Verification Update
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Our compliance team reviewed your listing submission for <strong>"${title}"</strong>, but could not approve it in its current state.
    </p>

    <!-- Reason Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff6f3; border-left: 4px solid #ff5328; border-radius: 0 10px 10px 0; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <div style="font-size: 12px; font-weight: 700; color: #e5391a; text-transform: uppercase; margin-bottom: 4px;">
            Feedback / Required Changes:
          </div>
          <div style="font-size: 14px; color: #0a1f46; line-height: 1.5;">
            ${reason}
          </div>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #3c475b;">
      Please update your listing details or re-upload clear photos and documents to resubmit for approval.
    </p>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${editUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Edit & Resubmit Listing
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Listing Revision Required',
    preheader: `Revisions required for your listing "${options.propertyTitle}": ${options.reason || 'Update details'}`,
    content,
  });

  const text = `Hello ${options.ownerName || 'Property Owner'},\n\nYour listing "${options.propertyTitle}" requires revisions.\nReason: ${options.reason || 'Criteria not met'}\n\nEdit listing: ${editUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Price Drop Alert on Saved Properties
 */
export function getPropertyPriceDropAlertEmail(options: PropertyPriceDropAlertEmailOptions): RenderedEmail {
  const name = options.recipientName ? escapeHtml(options.recipientName) : 'Property Seeker';
  const title = escapeHtml(options.propertyTitle);
  const oldPriceFormatted = `₹${options.oldPrice.toLocaleString('en-IN')}`;
  const newPriceFormatted = `₹${options.newPrice.toLocaleString('en-IN')}`;
  const priceDifference = options.oldPrice - options.newPrice;
  const savingsFormatted = priceDifference > 0 ? `₹${priceDifference.toLocaleString('en-IN')}` : '';
  const subject = `Price Drop Alert: ${savingsFormatted ? `Save ${savingsFormatted} on ` : ''}"${options.propertyTitle}"`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const propertyUrl = options.propertyUrl || `${clientUrl}/properties/${options.propertyId}`;

  const content = `
    <!-- Price Drop Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #ffffff; background-color: #ff5328; padding: 4px 10px; border-radius: 6px;">
        📉 Price Reduced
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Price Drop on a Property You Tracked!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Great news! The owner of <strong>"${title}"</strong>${options.locality ? ` in ${escapeHtml(options.locality)}` : ''} has just reduced the asking price:
    </p>

    <!-- Price Comparison Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1.5px solid #0e9a00; border-radius: 12px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 22px 20px; text-align: center;">
          <div style="font-size: 13px; color: #626a78; text-decoration: line-through; margin-bottom: 4px;">
            Previous: ${oldPriceFormatted}
          </div>
          <div style="font-size: 32px; font-weight: 800; color: #0a1f46; font-family: 'Inter', sans-serif; margin-bottom: 6px;">
            ${newPriceFormatted}
          </div>
          ${savingsFormatted ? `<div style="font-size: 13px; font-weight: 700; color: #0e9a00; background-color: #ebfbe6; display: inline-block; padding: 4px 12px; border-radius: 999px;">You save ${savingsFormatted}</div>` : ''}
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${propertyUrl}" class="responsive-button" style="display: inline-block; background-color: #ff5328; color: #ffffff; font-size: 14px; font-weight: 700; text-decoration: none; padding: 13px 32px; border-radius: 8px;">
            View Property & Contact Owner →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Price Drop Alert',
    preheader: `Price drop on "${options.propertyTitle}": Now ${newPriceFormatted} (was ${oldPriceFormatted}).`,
    content,
  });

  const text = `Hello ${options.recipientName || 'Property Seeker'},\n\nPrice drop alert on "${options.propertyTitle}"!\nNew Price: ${newPriceFormatted} (Previous: ${oldPriceFormatted})\n\nView details: ${propertyUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Saved Search Matching Properties Digest
 */
export function getSavedSearchMatchesEmail(options: SavedSearchMatchesEmailOptions): RenderedEmail {
  const name = options.recipientName ? escapeHtml(options.recipientName) : 'Property Seeker';
  const searchTitle = escapeHtml(options.searchTitle);
  const count = options.properties.length;
  const subject = `${count} New ${count === 1 ? 'Property' : 'Properties'} Matching Your Saved Search "${options.searchTitle}"`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const searchUrl = options.searchUrl || `${clientUrl}/properties`;

  const propertyCardsHtml = options.properties
    .slice(0, 3)
    .map((p) => {
      const propTitle = escapeHtml(p.title);
      const propPrice = `₹${p.price.toLocaleString('en-IN')}`;
      const propLocality = p.locality ? escapeHtml(p.locality) : '';
      const specs = [
        p.bedrooms ? `${p.bedrooms} BHK` : null,
        p.areaSqft ? `${p.areaSqft} sq.ft` : null,
        propLocality,
      ].filter(Boolean).join(' • ');

      return `
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border: 1px solid #e6e9ed; border-radius: 8px; margin-bottom: 14px; overflow: hidden;">
          <tr>
            <td style="padding: 16px 18px; background-color: #ffffff;">
              <div style="font-size: 16px; font-weight: 700; color: #0a1f46; margin-bottom: 4px;">
                ${propTitle}
              </div>
              <div style="font-size: 13px; color: #626a78; margin-bottom: 8px;">
                ${specs}
              </div>
              <div style="font-size: 16px; font-weight: 800; color: #0e9a00;">
                ${propPrice}
              </div>
            </td>
            <td align="right" style="padding-right: 18px; vertical-align: middle;">
              <a href="${clientUrl}/properties/${p.id}" style="display: inline-block; font-size: 13px; font-weight: 600; color: #0e9a00; background-color: #ebfbe6; text-decoration: none; padding: 8px 16px; border-radius: 6px;">
                View →
              </a>
            </td>
          </tr>
        </table>
      `;
    })
    .join('');

  const content = `
    <!-- Matches Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        🔔 Saved Search Alert
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      New Properties Matching "${searchTitle}"
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      We found <strong>${count} new ${count === 1 ? 'listing' : 'listings'}</strong> matching your saved search criteria in Hyderabad:
    </p>

    ${propertyCardsHtml}

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 16px 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${searchUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 30px; border-radius: 8px;">
            Explore All Matching Listings
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: `Saved Search Alert: ${options.searchTitle}`,
    preheader: `We found ${count} new properties matching your search "${options.searchTitle}".`,
    content,
  });

  const text = `Hello ${options.recipientName || 'Property Seeker'},\n\nWe found ${count} new properties matching your saved search "${options.searchTitle}".\n\nExplore listings: ${searchUrl}`;

  return { subject, html, text };
}

/**
 * Generates email warning owner of upcoming 45-day property listing expiration
 */
export function getPropertyExpiringAlertEmail(options: PropertyExpiringAlertEmailOptions): RenderedEmail {
  const name = options.ownerName ? escapeHtml(options.ownerName) : 'Property Owner';
  const title = escapeHtml(options.propertyTitle);
  const expiryDate = options.expirationDate.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const subject = `Urgent: Your Property Listing "${options.propertyTitle}" Expires in ${options.daysRemaining} Days`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const renewUrl = options.renewUrl || `${clientUrl}/dashboard/listings`;

  const content = `
    <!-- Expiry Alert Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #e5391a; background-color: #ffebe6; padding: 4px 10px; border-radius: 6px;">
        ⚠️ Listing Expiring Soon
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your 45-Day Listing Period is Ending
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Your property listing <strong>"${title}"</strong> is scheduled to expire on <strong>${expiryDate}</strong> (${options.daysRemaining} days remaining).
    </p>

    <!-- Info Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff6f3; border-left: 4px solid #ff5328; border-radius: 0 10px 10px 0; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #e5391a; margin-bottom: 6px;">
            Keep receiving buyer leads:
          </div>
          <div style="font-size: 14px; color: #3c475b; line-height: 1.5;">
            Renewing now extends your listing for another 45 days, keeping it visible to verified buyers and tenants without downtime.
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${renewUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Renew Listing (45 Days) →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Property Listing Expiring Soon',
    preheader: `Your listing "${options.propertyTitle}" will expire in ${options.daysRemaining} days on ${expiryDate}. Renew now to stay active.`,
    content,
  });

  const text = `Hello ${options.ownerName || 'Property Owner'},\n\nYour listing "${options.propertyTitle}" expires in ${options.daysRemaining} days on ${expiryDate}.\n\nRenew your listing: ${renewUrl}`;

  return { subject, html, text };
}

/**
 * Generates email alerting owner that 45-day property listing has expired
 */
export function getPropertyExpiredEmail(options: PropertyExpiredEmailOptions): RenderedEmail {
  const name = options.ownerName ? escapeHtml(options.ownerName) : 'Property Owner';
  const title = escapeHtml(options.propertyTitle);
  const subject = `Your Property Listing Has Expired: "${options.propertyTitle}" — Reality Snap`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const renewUrl = options.renewUrl || `${clientUrl}/dashboard/listings`;

  const content = `
    <!-- Expired Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #626a78; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px;">
        ⏱️ Listing Expired
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your Property Listing is Now Expired
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      The 45-day active listing period for <strong>"${title}"</strong> has concluded. Your listing has been automatically delisted from public search results to ensure catalogue freshness.
    </p>

    <!-- Renewal Info Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #0a6200; text-transform: uppercase; margin-bottom: 8px;">
            Want to continue selling or renting?
          </div>
          <div style="font-size: 14px; color: #0a1f46; line-height: 1.5;">
            Your listing details, photos, and inquiry history remain completely intact in your dashboard. You can reactivate this listing with 1 click for another 45-day cycle.
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${renewUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Reactivate Listing Now →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Property Listing Expired',
    preheader: `Your property listing "${options.propertyTitle}" has expired after 45 days. Click to reactivate.`,
    content,
  });

  const text = `Hello ${options.ownerName || 'Property Owner'},\n\nYour listing "${options.propertyTitle}" has expired after 45 days.\n\nReactivate listing: ${renewUrl}`;

  return { subject, html, text };
}

