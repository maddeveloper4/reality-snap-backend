import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface NewsletterWelcomeEmailOptions {
  subscriberEmail: string;
  preferences?: string[];
  unsubscribeUrl?: string;
}

export interface MarketTrendItem {
  locality: string;
  avgPricePerSqft: string;
  growthPercentage: string;
  trending: 'up' | 'stable' | 'down';
}

export interface WeeklyMarketDigestEmailOptions {
  subscriberEmail: string;
  editionDate?: string;
  marketHighlights: string[];
  trendingLocalities: MarketTrendItem[];
  featuredLaunchesUrl?: string;
  unsubscribeUrl?: string;
}

/**
 * Generates email welcoming a new subscriber to Reality Snap Market Intelligence
 */
export function getNewsletterWelcomeEmail(options: NewsletterWelcomeEmailOptions): RenderedEmail {
  const email = escapeHtml(options.subscriberEmail);
  const subject = 'Welcome to Reality Snap Market Intelligence & Real Estate Insights';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const unsubscribeUrl = options.unsubscribeUrl || `${clientUrl}/newsletter/unsubscribe?email=${encodeURIComponent(options.subscriberEmail)}`;

  const content = `
    <!-- Intelligence Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        📊 Market Intelligence
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Welcome to Reality Snap Insights!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello,
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for subscribing (<strong>${email}</strong>) to Reality Snap's Hyderabad Market Intelligence. Every week, our data analytics team compiles verified transaction trends, infrastructure updates, and high-yield investment picks.
    </p>

    <!-- Value Prop Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #0a6200; text-transform: uppercase; margin-bottom: 10px;">
            What you will receive:
          </div>
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">📈</span> Weekly Locality Price-Per-Sqft Trends & Growth Charts
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">🏗️</span> RERA-Approved Developer Launches & Early-Bird Pre-launches
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">🔨</span> Live Distressed Property Auction Bulletins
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
          <a href="${clientUrl}/magazine" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Read Latest Digital Magazine Edition →
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 11px; color: #a9afba; text-align: center;">
      You can manage your newsletter preferences or <a href="${unsubscribeUrl}" style="color: #626a78; text-decoration: underline;">unsubscribe</a> at any time.
    </p>
  `;

  const html = renderBaseLayout({
    title: 'Welcome to Reality Snap Insights',
    preheader: 'Welcome! You are now subscribed to verified Hyderabad real estate market intelligence.',
    content,
  });

  const text = `Welcome to Reality Snap Market Intelligence!\n\nYou (${options.subscriberEmail}) will now receive weekly real estate price trends, new project launches, and investment insights across Hyderabad.\n\nRead online: ${clientUrl}/magazine\nUnsubscribe: ${unsubscribeUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Weekly Hyderabad Market Digest
 */
export function getWeeklyMarketDigestEmail(options: WeeklyMarketDigestEmailOptions): RenderedEmail {
  const edition = options.editionDate || new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const subject = `📊 Hyderabad Real Estate Intelligence: ${edition} Edition — Reality Snap`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const launchesUrl = options.featuredLaunchesUrl || `${clientUrl}/projects`;
  const unsubscribeUrl = options.unsubscribeUrl || `${clientUrl}/newsletter/unsubscribe?email=${encodeURIComponent(options.subscriberEmail)}`;

  const highlightsHtml = options.marketHighlights
    .map((h) => `<li style="margin-bottom: 8px; font-size: 14px; color: #3c475b; line-height: 1.5;">${escapeHtml(h)}</li>`)
    .join('');

  const localitiesHtml = options.trendingLocalities
    .map((loc) => `
      <tr>
        <td style="padding: 10px 12px; font-size: 14px; font-weight: 600; color: #0a1f46; border-bottom: 1px solid #e6e9ed;">${escapeHtml(loc.locality)}</td>
        <td style="padding: 10px 12px; font-size: 14px; color: #3c475b; border-bottom: 1px solid #e6e9ed; text-align: center;">${escapeHtml(loc.avgPricePerSqft)}</td>
        <td style="padding: 10px 12px; font-size: 14px; font-weight: 700; color: #0e9a00; border-bottom: 1px solid #e6e9ed; text-align: right;">+${escapeHtml(loc.growthPercentage)} YoY</td>
      </tr>
    `)
    .join('');

  const content = `
    <!-- Edition Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px;">
        Hyderabad Market Report • ${edition}
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Hyderabad Property Digest & Price Trends
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Here is your curated weekly briefing on Hyderabad's real estate market performance:
    </p>

    <!-- Key Takeaways -->
    <div style="background-color: #fafbfc; border-left: 4px solid #0e9a00; border-radius: 0 8px 8px 0; padding: 16px 20px; margin-bottom: 24px;">
      <div style="font-size: 13px; font-weight: 700; color: #0a1f46; text-transform: uppercase; margin-bottom: 8px;">
        Key Market Highlights:
      </div>
      <ul style="margin: 0; padding-left: 18px;">
        ${highlightsHtml}
      </ul>
    </div>

    <!-- Locality Table -->
    <div style="font-size: 14px; font-weight: 700; color: #0a1f46; text-transform: uppercase; margin-bottom: 8px;">
      Top Trending Growth Corridors:
    </div>
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #ffffff; border: 1px solid #e6e9ed; border-radius: 8px; margin-bottom: 24px; overflow: hidden;">
      <tr style="background-color: #f8fafc;">
        <th style="padding: 10px 12px; font-size: 12px; color: #626a78; text-align: left;">Locality</th>
        <th style="padding: 10px 12px; font-size: 12px; color: #626a78; text-align: center;">Avg Price / Sq.Ft</th>
        <th style="padding: 10px 12px; font-size: 12px; color: #626a78; text-align: right;">Appreciation</th>
      </tr>
      ${localitiesHtml}
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${launchesUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Explore Trending Luxury Projects →
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 11px; color: #a9afba; text-align: center;">
      <a href="${unsubscribeUrl}" style="color: #626a78; text-decoration: underline;">Unsubscribe</a> from market digest emails.
    </p>
  `;

  const html = renderBaseLayout({
    title: `Hyderabad Market Intelligence (${edition})`,
    preheader: `Weekly Hyderabad property trends: Top corridor appreciation & new launches for ${edition}.`,
    content,
  });

  const text = `Hyderabad Property Digest (${edition})\n\nExplore market trends and new luxury launches:\n${launchesUrl}\n\nUnsubscribe: ${unsubscribeUrl}`;

  return { subject, html, text };
}
