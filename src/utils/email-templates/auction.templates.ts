import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface AuctionOutbidEmailOptions {
  bidderName?: string;
  auctionTitle?: string;
  currentHighestBid: number;
  auctionId?: string;
  auctionUrl?: string;
}

/**
 * Generates branded HTML and plain-text email when a bidder is outbid in a live auction
 */
export function getAuctionOutbidEmail(options: AuctionOutbidEmailOptions): RenderedEmail {
  const name = options.bidderName ? escapeHtml(options.bidderName) : 'Valued Bidder';
  const auctionTitle = options.auctionTitle ? escapeHtml(options.auctionTitle) : 'Live Property Auction';
  const formattedBid = options.currentHighestBid.toLocaleString('en-IN');
  const subject = `You have been outbid on Reality Snap Live Auction`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const actionUrl = options.auctionUrl || (options.auctionId ? `${clientUrl}/auctions/${options.auctionId}` : `${clientUrl}/auctions`);


  const content = `
    <!-- Urgency Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #ffffff; background-color: #ff5328; padding: 4px 10px; border-radius: 6px;">
        ⚡ Outbid Alert
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      You've Been Outbid!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Another participant has placed a higher bid on <strong>${auctionTitle}</strong>.
    </p>

    <!-- Higher Bid Alert Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 28px 0;">
      <tr>
        <td style="background-color: #fff6f3; border: 1.5px solid #ff7a52; border-radius: 12px; padding: 24px 20px; text-align: center;">
          <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #ff5328; margin-bottom: 6px;">
            New Highest Bid
          </div>
          <div style="font-size: 32px; font-weight: 800; color: #0a1f46; margin: 4px 0 12px 0; font-family: 'Inter', sans-serif;">
            ₹${formattedBid}
          </div>
          <div style="font-size: 13px; color: #626a78;">
            Don't miss your chance! Counter with a new bid before time runs out.
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action Button -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 28px 0;">
      <tr>
        <td align="center">
          <a href="${actionUrl}" class="responsive-button" style="display: inline-block; background-color: #ff5328; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 8px; box-shadow: 0 4px 10px rgba(255, 83, 40, 0.25);">
            Place Counter Bid Now →
          </a>
        </td>
      </tr>
    </table>

    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fafbfc; border-left: 3px solid #0e9a00; border-radius: 0 8px 8px 0;">
      <tr>
        <td style="padding: 12px 16px; font-size: 13px; color: #626a78; line-height: 1.5;">
          <strong>Tip:</strong> You can set automated proxy bids or monitor the live auction screen in real-time with zero latency.
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Outbid Notification',
    preheader: `You have been outbid. New highest bid: ₹${formattedBid}. Place a counter bid now.`,
    content,
  });

  const text = `Hello ${options.bidderName || 'Bidder'},\n\nA new higher bid of ₹${formattedBid} has been placed on the live auction.\n\nVisit the live auction page to place a new bid before time runs out:\n${actionUrl}`;

  return { subject, html, text };
}
