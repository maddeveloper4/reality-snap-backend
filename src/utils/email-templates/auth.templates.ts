import { escapeHtml, renderBaseLayout } from './base-layout.template';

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
