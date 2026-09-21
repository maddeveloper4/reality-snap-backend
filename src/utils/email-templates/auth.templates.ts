import { escapeHtml, renderBaseLayout } from './base-layout.template';
import { config } from '../../config/env.config';

export interface PasswordResetEmailOptions {
  name?: string;
  otp: string;
  expiresInMinutes?: number;
}

export interface VerificationOtpEmailOptions {
  name?: string;
  otp: string;
  type?: string;
  expiresInMinutes?: number;
}

export interface WelcomeUserEmailOptions {
  name?: string;
  email: string;
  role?: string;
}

export interface PasswordChangedSecurityEmailOptions {
  name?: string;
  changeDate?: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface NewDeviceLoginAlertEmailOptions {
  name?: string;
  loginDate?: Date;
  ipAddress?: string;
  userAgent?: string;
  city?: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/**
 * Generates branded HTML and plain-text email for Password Reset OTP
 */
export function getPasswordResetEmail(options: PasswordResetEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'there';
  const otp = options.otp;
  const expiry = options.expiresInMinutes || 10;
  const subject = 'Password Reset OTP — Reality Snap';

  const content = `
    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Password Reset Request
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      We received a request to reset your password for your Reality Snap account. Use the one-time verification code below to complete your password reset:
    </p>

    <!-- OTP Code Display Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center" style="background-color: #f1fff9; border: 2px dashed #0e9a00; border-radius: 12px; padding: 24px 20px; text-align: center;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #0e9a00; margin-bottom: 8px;">
            One-Time Password (OTP)
          </div>
          <div class="otp-code" style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #0a1f46; font-family: 'Courier New', Courier, monospace; margin: 4px 0 10px 0;">
            ${otp}
          </div>
          <div style="font-size: 12px; font-weight: 600; color: #0a6200;">
            ⏱ Valid for ${expiry} minutes only
          </div>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #626a78;">
      Enter this code on the password reset page to choose a new password. Do not share this OTP with anyone, including Reality Snap staff.
    </p>

    <!-- Security Warning Note -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fafbfc; border-left: 3px solid #d0d3d9; border-radius: 0 8px 8px 0; margin-bottom: 8px;">
      <tr>
        <td style="padding: 12px 16px; font-size: 13px; color: #626a78; line-height: 1.5;">
          <strong>Didn't request a password reset?</strong> If you did not make this request, you can safely ignore this email. Your password will remain unchanged.
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Password Reset Request',
    preheader: `Your Reality Snap password reset code is ${otp}. Valid for ${expiry} minutes.`,
    content,
  });

  const text = `Hello ${options.name || 'there'},\n\nWe received a request to reset your password for your Reality Snap account.\n\nYour OTP Code: ${otp}\n(Valid for ${expiry} minutes)\n\nIf you did not request this, please ignore this email.`;

  return { subject, html, text };
}

/**
 * Generates branded HTML and plain-text email for Account Verification OTP (Signup / Login)
 */
export function getVerificationOtpEmail(options: VerificationOtpEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'there';
  const otp = options.otp;
  const expiry = options.expiresInMinutes || 10;
  const typeLabel = options.type ? options.type.toUpperCase() : 'Account';
  const subject = 'Verification OTP — Reality Snap';

  const content = `
    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Verify Your Account
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Thank you for joining Reality Snap. Please verify your ${typeLabel} verification request by entering the 6-digit one-time code below:
    </p>

    <!-- OTP Code Display Card -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center" style="background-color: #f1fff9; border: 2px dashed #0e9a00; border-radius: 12px; padding: 24px 20px; text-align: center;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #0e9a00; margin-bottom: 8px;">
            Verification Code
          </div>
          <div class="otp-code" style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #0a1f46; font-family: 'Courier New', Courier, monospace; margin: 4px 0 10px 0;">
            ${otp}
          </div>
          <div style="font-size: 12px; font-weight: 600; color: #0a6200;">
            ⏱ Valid for ${expiry} minutes only
          </div>
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #626a78;">
      Enter this code on the verification screen to authenticate and unlock full access to your Reality Snap features.
    </p>

    <!-- Security Warning Note -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fafbfc; border-left: 3px solid #d0d3d9; border-radius: 0 8px 8px 0; margin-bottom: 8px;">
      <tr>
        <td style="padding: 12px 16px; font-size: 13px; color: #626a78; line-height: 1.5;">
          <strong>Security Note:</strong> Reality Snap will never ask for your OTP over phone, email, or messaging apps.
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Verify Your Account',
    preheader: `Your Reality Snap verification OTP is ${otp}. Valid for ${expiry} minutes.`,
    content,
  });

  const text = `Hello ${options.name || 'there'},\n\nYour Reality Snap verification OTP is ${otp}.\nIt will expire in ${expiry} minutes.\n\nIf you did not request this, please ignore this email.`;

  return { subject, html, text };
}

/**
 * Generates onboarding Welcome Email for newly registered users
 */
export function getWelcomeUserEmail(options: WelcomeUserEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'there';
  const rawRole = typeof options.role === 'object' && options.role !== null ? (options.role as any).slug : options.role;
  const role = rawRole ? escapeHtml(String(rawRole).toLowerCase()) : 'buyer';
  const subject = 'Welcome to Reality Snap — Hyderabad Premier Real Estate Marketplace';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const content = `
    <!-- Welcome Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 6px;">
        🎉 Welcome to Reality Snap
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Welcome to Reality Snap, ${name}!
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      We are thrilled to welcome you to Hyderabad's premier real estate intelligence and verified property marketplace.
    </p>

    <!-- Getting Started Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1fff9; border: 1px solid #cdf5c2; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #0a6200; text-transform: uppercase; margin-bottom: 10px;">
            Quick Start Guide:
          </div>
          <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">🏡</span> <strong>Explore Verified Properties:</strong> Filter thousands of verified flats, villas, and plots across Gachibowli, Kondapur, Kokapet, and Jubilee Hills.
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">🔨</span> <strong>Live Auctions:</strong> Bid on exclusive residential and commercial distressed assets with zero latency.
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-size: 14px; color: #0a1f46;">
                <span style="color: #0e9a00; font-weight: bold; margin-right: 8px;">🤖</span> <strong>AI Valuation & Staging:</strong> Get instant price estimates and virtual home staging with a single click.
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
          <a href="${clientUrl}/properties" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Start Exploring Properties →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Welcome to Reality Snap',
    preheader: 'Welcome to Reality Snap! Discover verified properties, live auctions, and AI valuation in Hyderabad.',
    content,
  });

  const text = `Welcome to Reality Snap, ${options.name || 'there'}!\n\nExplore thousands of verified properties and live auctions in Hyderabad:\n${clientUrl}/properties`;

  return { subject, html, text };
}

/**
 * Generates Security Alert when account password is changed
 */
export function getPasswordChangedSecurityEmail(options: PasswordChangedSecurityEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'there';
  const changeDate = (options.changeDate || new Date()).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const subject = 'Security Alert: Your Reality Snap Password Was Changed';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const supportUrl = `${clientUrl}/contact`;

  const content = `
    <!-- Security Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px;">
        🔒 Security Notification
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      Your Password Was Changed
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      The password for your Reality Snap account was successfully changed on <strong>${changeDate}</strong>.
    </p>

    <!-- Security Info Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          ${options.ipAddress ? `<div style="font-size: 13px; color: #626a78; margin-bottom: 4px;"><strong>IP Address:</strong> ${escapeHtml(options.ipAddress)}</div>` : ''}
          <div style="font-size: 13px; color: #626a78;"><strong>Timestamp:</strong> ${changeDate}</div>
        </td>
      </tr>
    </table>

    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff6f3; border-left: 4px solid #ff5328; border-radius: 0 10px 10px 0; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 16px 20px;">
          <div style="font-size: 13px; font-weight: 700; color: #e5391a; margin-bottom: 4px;">
            Didn't make this change?
          </div>
          <div style="font-size: 14px; color: #3c475b; line-height: 1.5;">
            If you did not perform this password change, your account may have been compromised. Please immediately reset your password and contact our support team.
          </div>
        </td>
      </tr>
    </table>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${supportUrl}" class="responsive-button" style="display: inline-block; background-color: #ff5328; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Contact Security Support →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'Password Changed Notification',
    preheader: `Your Reality Snap password was changed on ${changeDate}.`,
    content,
  });

  const text = `Hello ${options.name || 'there'},\n\nYour Reality Snap account password was changed on ${changeDate}.\n\nIf you did not make this change, please contact support immediately: ${supportUrl}`;

  return { subject, html, text };
}

/**
 * Generates Security Alert when login occurs from a new device/IP
 */
export function getNewDeviceLoginAlertEmail(options: NewDeviceLoginAlertEmailOptions): RenderedEmail {
  const name = options.name ? escapeHtml(options.name) : 'there';
  const loginDate = (options.loginDate || new Date()).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const subject = 'Security Alert: New Sign-in to Your Reality Snap Account';

  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';
  const sessionsUrl = `${clientUrl}/dashboard/security`;

  const content = `
    <!-- Security Badge -->
    <div style="margin-bottom: 12px;">
      <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #0a1f46; background-color: #e6e9ed; padding: 4px 10px; border-radius: 6px;">
        🛡️ New Device Sign-In
      </span>
    </div>

    <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 700; color: #0a1f46; letter-spacing: -0.3px;">
      New Sign-in Detected
    </h1>
    <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      Hello ${name},
    </p>
    <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #3c475b;">
      We detected a new login to your Reality Snap account:
    </p>

    <!-- Sign-in Details Box -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e6e9ed; border-radius: 10px; margin: 0 0 24px 0;">
      <tr>
        <td style="padding: 18px 20px;">
          <div style="font-size: 13px; color: #626a78; margin-bottom: 6px;"><strong>Date & Time:</strong> ${loginDate}</div>
          ${options.ipAddress ? `<div style="font-size: 13px; color: #626a78; margin-bottom: 6px;"><strong>IP Address:</strong> ${escapeHtml(options.ipAddress)}</div>` : ''}
          ${options.userAgent ? `<div style="font-size: 13px; color: #626a78; margin-bottom: 6px;"><strong>Browser/App:</strong> ${escapeHtml(options.userAgent)}</div>` : ''}
          ${options.city ? `<div style="font-size: 13px; color: #626a78;"><strong>Location:</strong> ${escapeHtml(options.city)}</div>` : ''}
        </td>
      </tr>
    </table>

    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #626a78;">
      If this was you, you can safely disregard this email. If this wasn't you, review your active sessions and revoke unauthorized devices immediately.
    </p>

    <!-- Call to Action -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 0 24px 0;">
      <tr>
        <td align="center">
          <a href="${sessionsUrl}" class="responsive-button" style="display: inline-block; background-color: #0e9a00; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 32px; border-radius: 8px;">
            Manage Active Sessions →
          </a>
        </td>
      </tr>
    </table>
  `;

  const html = renderBaseLayout({
    title: 'New Device Sign-in Detected',
    preheader: `New sign-in to your Reality Snap account on ${loginDate}.`,
    content,
  });

  const text = `Hello ${options.name || 'there'},\n\nNew sign-in detected on your Reality Snap account:\nTimestamp: ${loginDate}\nIP: ${options.ipAddress || 'N/A'}\n\nReview sessions: ${sessionsUrl}`;

  return { subject, html, text };
}
