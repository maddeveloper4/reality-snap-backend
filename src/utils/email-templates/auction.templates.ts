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

export interface AuctionRegistrationApprovedEmailOptions {
  bidderName?: string;
  auctionTitle: string;
  auctionId: string;
  startingBid: number;
  startTime: Date;
  depositAmount?: number;
  auctionUrl?: string;
}

export interface AuctionWinnerSettlementEmailOptions {
  winnerName?: string;
  auctionTitle: string;
  auctionId: string;
  winningBid: number;
  reservePrice?: number;
  emdAdjustmentAmount?: number;
  settlementDeadlineDays?: number;
  auctionUrl?: string;
}

export interface AuctionOwnerConcludedEmailOptions {
  ownerName?: string;
  auctionTitle: string;
  auctionId: string;
  winningBid?: number;
  highestBidderName?: string;
  totalBidsCount?: number;
  status: 'completed' | 'reserve_not_met';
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

/**
 * Generates email confirming auction registration and EMD deposit approval
 */
export function getAuctionRegistrationApprovedEmail(options: AuctionRegistrationApprovedEmailOptions): RenderedEmail {
  const name = options.bidderName ? escapeHtml(options.bidderName) : 'Approved Bidder';
  const title = escapeHtml(options.auctionTitle);
  const startFormatted = options.startTime.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const startingBidFormatted = `₹${options.startingBid.toLocaleString('en-IN')}`;
  const subject = `Registration Approved for Live Auction: "${options.auctionTitle}" — Reality Snap`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const auctionUrl = options.auctionUrl || `${clientUrl}/auctions/${options.auctionId}`;

  const content = `
    <!-- Registration Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        ✓ Bidder Eligibility Confirmed
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Auction Registration Approved!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Your EMD escrow deposit has been verified. You are now officially cleared to participate in the live bidding for <strong>"${title}"</strong>.
    </p>

    <!-- Auction Summary Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Auction Start:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46; font-weight: 700;">${startFormatted}</td>
            </tr>
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Starting Base Price:</td>
              <td style="padding-bottom: 8px; font-size: 16px; color: #0e9a00; font-weight: 800;">${startingBidFormatted}</td>
            </tr>
            ${options.depositAmount ? `<tr>
              <td style="font-size: 13px; color: #626a78; font-weight: 600;">EMD Escrow Locked:</td>
              <td style="font-size: 14px; color: #0a1f46; font-weight: 600;">₹${options.depositAmount.toLocaleString('en-IN')} (Refundable)</td>
            </tr>` : ''}
          </table>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${auctionUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Enter Auction Room & Set Alerts →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Auction Registration Approved',
    preheader: `Your bidder registration for "${options.auctionTitle}" is approved. Starting bid: ${startingBidFormatted}.`,
    content,
  });

  const text = `Hello ${options.bidderName || 'Bidder'},\n\nYour registration for live auction "${options.auctionTitle}" is approved!\nStarts: ${startFormatted}\nStarting Price: ${startingBidFormatted}\n\nAuction Room: ${auctionUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for the Winning Bidder when an auction concludes
 */
export function getAuctionWinnerSettlementEmail(options: AuctionWinnerSettlementEmailOptions): RenderedEmail {
  const name = options.winnerName ? escapeHtml(options.winnerName) : 'Winning Bidder';
  const title = escapeHtml(options.auctionTitle);
  const winningBidFormatted = `₹${options.winningBid.toLocaleString('en-IN')}`;
  const subject = `🏆 CONGRATULATIONS! You Won the Live Auction for "${options.auctionTitle}"`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const settlementUrl = `${clientUrl}/dashboard/auctions`;

  const content = `
    <!-- Celebration Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #0a1f46; background-color: #ffd789; padding: 5px 12px; border-radius: 6px;">
        🏆 AUCTION WINNER CONFIRMED
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 24px; font-weight: 800; color: #0a1f46; letter-spacing: -0.3px;">
      Congratulations on Your Winning Bid!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      The live auction for <strong>"${title}"</strong> has officially concluded, and you placed the winning highest bid!
    </p>

    <!-- Winning Bid Certificate Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 2px solid #0e9a00; border-radius: 12px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 24px 20px; text-align: center;">
          <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #0a6200; margin-bottom: 6px;">
            Final Settled Purchase Price
          </div>
          <div style="font-size: 34px; font-weight: 800; color: #0a1f46; font-family: 'Inter', sans-serif; margin-bottom: 8px;">
            ${winningBidFormatted}
          </div>
          <div style="font-size: 13px; color: #0e9a00; font-weight: 600;">
            ✓ Your EMD deposit has been credited toward this settlement
          </div>
        </td>
      </tr>
    </table>

    <!-- Next Steps Checklist -->
    <div style="background-color: #fafbfc; border-left: 4px solid #0a1f46; border-radius: 0 8px 8px 0; padding: 18px 20px; margin-bottom: 24px;">
      <div style="font-size: 13px; font-weight: 700; color: #0a1f46; text-transform: uppercase; margin-bottom: 10px;">
        Next Steps & 72-Hour Settlement Timeline:
      </div>
      <ol style="margin: 0; padding-left: 18px; font-size: 14px; color: #3c475b; line-height: 1.6;">
        <li>Our legal escrow partner will verify property title documents and prepare the Sale Agreement.</li>
        <li>Execute digital sign-off and schedule the registration date at the Hyderabad Sub-Registrar Office.</li>
        <li>Complete balance fund transfers via designated escrow account.</li>
      </ol>
    </div>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${settlementUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 34px; border-radius: 8px;">
            Proceed to Settlement Desk →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Auction Won — Congratulations!',
    preheader: `Congratulations! You won the live auction for "${options.auctionTitle}" with ${winningBidFormatted}.`,
    content,
  });

  const text = `Congratulations ${options.winnerName || 'Winner'}!\n\nYou won the live auction for "${options.auctionTitle}" with a final winning bid of ${winningBidFormatted}.\n\nPlease access your settlement desk: ${settlementUrl}`;

  return { subject, html, text };
}

/**
 * Generates email for Property Owner when their live auction concludes
 */
export function getAuctionOwnerConcludedEmail(options: AuctionOwnerConcludedEmailOptions): RenderedEmail {
  const name = options.ownerName ? escapeHtml(options.ownerName) : 'Property Seller';
  const title = escapeHtml(options.auctionTitle);
  const winningBidFormatted = options.winningBid ? `₹${options.winningBid.toLocaleString('en-IN')}` : 'N/A';
  const subject = `Live Auction Concluded: "${options.auctionTitle}" — Reality Snap`;

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const dashboardUrl = `${clientUrl}/dashboard/auctions`;

  const content = `
    <!-- Concluded Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px;">
        Auction Concluded
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your Live Auction Has Ended
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      The scheduled live auction for your property <strong>"${title}"</strong> has concluded.
    </p>

    <!-- Auction Result Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Highest Winning Bid:</td>
              <td style="padding-bottom: 8px; font-size: 18px; color: #0e9a00; font-weight: 800; text-align: right;">${winningBidFormatted}</td>
            </tr>
            ${options.highestBidderName ? `<tr>
              <td style="padding-bottom: 8px; font-size: 13px; color: #626a78; font-weight: 600;">Winning Bidder:</td>
              <td style="padding-bottom: 8px; font-size: 14px; color: #0a1f46; font-weight: 700; text-align: right;">${escapeHtml(options.highestBidderName)}</td>
            </tr>` : ''}
            ${options.totalBidsCount ? `<tr>
              <td style="font-size: 13px; color: #626a78; font-weight: 600;">Total Bids Placed:</td>
              <td style="font-size: 14px; color: #0a1f46; text-align: right;">${options.totalBidsCount} bids</td>
            </tr>` : ''}
          </table>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${dashboardUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            View Settlement & Buyer Details →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Auction Concluded',
    preheader: `Auction for "${options.auctionTitle}" concluded. Winning bid: ${winningBidFormatted}.`,
    content,
  });

  const text = `Hello ${options.ownerName || 'Seller'},\n\nYour live auction for "${options.auctionTitle}" has concluded.\nWinning Bid: ${winningBidFormatted}\n\nView details: ${dashboardUrl}`;

  return { subject, html, text };
}
