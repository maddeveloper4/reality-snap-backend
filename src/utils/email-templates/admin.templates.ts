import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { RenderedEmail } from './auth.templates';
import { config } from '../../config/env.config';

export interface KycApprovedEmailOptions {
  name?: string;
  dashboardUrl?: string;
}

export interface KycRejectedEmailOptions {
  name?: string;
  reason?: string;
  resubmitUrl?: string;
}

export interface AgentApprovedEmailOptions {
  name?: string;
  agencyName?: string;
  dashboardUrl?: string;
}

export interface AgentRejectedEmailOptions {
  name?: string;
  reason?: string;
  resubmitUrl?: string;
}

/**
 * Generates branded HTML and plain-text email for KYC Verification Approval
 */
export function getKycApprovedEmail(options: KycApprovedEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'Valued Member';
  const subject = 'KYC Verification Approved — Reality Snap';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const dashboardUrl = options.dashboardUrl || `${clientUrl}/dashboard`;


  const content = `
    <!-- Success Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        ✓ Identity Verified
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your KYC Verification is Approved!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Great news! Your KYC identity verification documents have been reviewed and approved by our compliance team.
    </p>

    <!-- Features Unlocked Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #0a6200; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">
            Unlocked Privileges & Features:
          </div>
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Unrestricted Live Auction Bidding
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Verified User Badge on all listings & inquiries
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Direct Developer & Agent Connect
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
          <a href="${dashboardUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Explore Your Dashboard →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'KYC Verification Approved',
    preheader: 'Your KYC identity verification has been approved. You now have full access to Reality Snap features.',
    content,
  });

  const text = `Hello ${options.name || 'Member'},\n\nYour KYC identity verification has been reviewed and approved. You now have full access to bidding, verified tools, and premium features on Reality Snap.\n\nVisit your dashboard: ${dashboardUrl}`;

  return { subject, html, text };
}

/**
 * Generates branded HTML and plain-text email for KYC Verification Rejection
 */
export function getKycRejectedEmail(options: KycRejectedEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'Valued Member';
  const reason = options.reason ? escapeHtml(options.reason) : 'Documents provided were unclear or invalid.';
  const subject = 'KYC Verification Update — Action Required — Reality Snap';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const resubmitUrl = options.resubmitUrl || `${clientUrl}/dashboard/buyer-verification`;


  const content = `
    <!-- Action Required Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #e5391a; background-color: #ffebe6; padding: 4px 10px; border-radius: 6px;">
        Action Required
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      KYC Verification Status Update
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for submitting your identity verification documents. Unfortunately, we were unable to verify your submission at this time.
    </p>

    <!-- Reason Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff6f3; border-left: 4px solid #ff5328; border-radius: 0 10px 10px 0; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <div style="font-size: 12px; font-weight: 700; color: #e5391a; text-transform: uppercase; margin-bottom: 4px;">
            Reason for Rejection:
          </div>
          <div style="font-size: 14px; color: #0a1f46; line-height: 1.5;">
            ${reason}
          </div>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #3c475b;">
      Please ensure your documents are clearly legible, not expired, and show all required corners and text clearly.
    </p>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${resubmitUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Re-upload Documents Now
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'KYC Verification Status Update',
    preheader: `Your KYC verification submission could not be approved: ${options.reason || 'Action Required'}`,
    content,
  });

  const text = `Hello ${options.name || 'Member'},\n\nYour KYC verification submission could not be approved at this time.\nReason: ${options.reason || 'Documents invalid or unclear'}\n\nPlease visit your dashboard to re-upload clear and valid documents:\n${resubmitUrl}`;

  return { subject, html, text };
}

/**
 * Generates branded HTML and plain-text email for Agent Application Approval
 */
export function getAgentApprovedEmail(options: AgentApprovedEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'Partner Agent';
  const agencyName = options.agencyName ? escapeHtml(options.agencyName) : undefined;
  const subject = 'Welcome to Reality Snap — Agent Application Approved';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const dashboardUrl = options.dashboardUrl || `${clientUrl}/dashboard`;


  const content = `
    <!-- Celebration Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        🎉 Agent Verified
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Welcome to the Reality Snap Agent Network!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Congratulations! Your agent registration${agencyName ? ` for <strong>${agencyName}</strong>` : ''} has been reviewed and officially verified by our team.
    </p>

    <!-- Checklist Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #0a6200; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">
            What you can do now:
          </div>
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Publish and manage verified property listings
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Receive high-intent buyer and tenant inquiries
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Manage your agency team roster and agent hierarchy
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">✓</span> Showcase your official Verified Agent badge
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
          <a href="${dashboardUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Access Agent Workspace →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Agent Application Approved',
    preheader: 'Welcome! Your Reality Snap agent profile has been verified and approved.',
    content,
  });

  const text = `Hello ${options.name || 'Partner Agent'},\n\nCongratulations! Your agent profile has been reviewed and verified on Reality Snap.\nYou can now post listings, manage teams, and receive verified leads.\n\nOpen your Agent Dashboard: ${dashboardUrl}`;

  return { subject, html, text };
}

/**
 * Generates branded HTML and plain-text email for Agent Application Rejection
 */
export function getAgentRejectedEmail(options: AgentRejectedEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'Partner Agent';
  const reason = options.reason ? escapeHtml(options.reason) : 'Agent verification criteria not fully met.';
  const subject = 'Agent Application Update — Reality Snap';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const resubmitUrl = options.resubmitUrl || `${clientUrl}/dashboard`;


  const content = `
    <!-- Action Required Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #e5391a; background-color: #ffebe6; padding: 4px 10px; border-radius: 6px;">
        Application Status
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Agent Verification Update
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for applying to join the Reality Snap Agent Directory. After reviewing your submission, our verification team was unable to approve your agent verification status at this time.
    </p>

    <!-- Reason Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff6f3; border-left: 4px solid #ff5328; border-radius: 0 10px 10px 0; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <div style="font-size: 12px; font-weight: 700; color: #e5391a; text-transform: uppercase; margin-bottom: 4px;">
            Feedback / Reason:
          </div>
          <div style="font-size: 14px; color: #0a1f46; line-height: 1.5;">
            ${reason}
          </div>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #3c475b;">
      You may update your profile information or contact our support desk for assistance with your verification.
    </p>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${resubmitUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Review Agent Profile
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Agent Verification Update',
    preheader: `Your agent verification status could not be approved at this time. Reason: ${options.reason || 'Criteria not met'}`,
    content,
  });

  const text = `Hello ${options.name || 'Partner Agent'},\n\nYour agent verification status could not be approved at this time.\nReason: ${options.reason || 'Verification criteria not met'}\n\nPlease visit your dashboard to review and update your profile:\n${resubmitUrl}`;

  return { subject, html, text };
}
