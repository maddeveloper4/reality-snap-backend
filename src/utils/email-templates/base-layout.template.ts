import { config } from '../../config/env.config';

export interface BaseEmailLayoutOptions {
  title?: string;
  preheader?: string;
  content: string;
}

/**
 * Escapes HTML characters to prevent XSS in email templates
 */
export function escapeHtml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Wraps content in the branded Reality Snap HTML email layout
 */
export function renderBaseLayout(options: BaseEmailLayoutOptions): string {
  const currentYear = new Date().getFullYear();
  const clientUrl = config.app?.frontendUrl || 'https://realitysnap.in';

  const preheaderHtml = options.preheader

    ? `<div style="display: none; max-height: 0px; overflow: hidden; mso-hide: all; font-size: 1px; line-height: 1px; color: #fff; opacity: 0;">
        ${escapeHtml(options.preheader)}
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>${escapeHtml(options.title || 'Reality Snap')}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; min-width: 100%; background-color: #f4f6f9; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; margin: 0 !important; border-radius: 0 !important; }
      .email-content { padding: 24px 20px !important; }
      .email-header { padding: 24px 20px 16px !important; }
      .email-footer { padding: 24px 20px !important; }
      .otp-code { font-size: 28px !important; letter-spacing: 6px !important; }
      .responsive-button { display: block !important; width: 100% !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f9; color: #3c475b;">
  ${preheaderHtml}
  
  <!-- Outer Table Container -->
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f4f6f9; table-layout: fixed;">
    <tr>
      <td align="center" style="padding: 32px 16px;">
        
        <!-- Main Email Card (Max width 600px) -->
        <!--[if (gte mso 9)|(IE)]>
        <table align="center" border="0" cellspacing="0" cellpadding="0" width="600">
        <tr>
        <td align="center" valign="top" width="600">
        <![endif]-->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" class="email-container" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e6e9ed; box-shadow: 0 4px 12px rgba(10, 31, 70, 0.04); overflow: hidden; text-align: left;">
          
          <!-- Header Bar -->
          <tr>
            <td class="email-header" style="padding: 32px 36px 20px 36px; border-bottom: 1px solid #f0f2f5;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <a href="${clientUrl}" target="_blank" style="text-decoration: none; display: inline-block;">
                      <table border="0" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="background: #0e9a00; border-radius: 8px; width: 34px; height: 34px; text-align: center; vertical-align: middle;">
                            <span style="color: #ffffff; font-size: 18px; font-weight: 800; font-family: 'Inter', sans-serif; line-height: 34px; display: block;">R</span>
                          </td>
                          <td style="padding-left: 12px;">
                            <span style="font-size: 20px; font-weight: 800; color: #0a1f46; letter-spacing: -0.5px; font-family: 'Inter', sans-serif;">REALITY<span style="color: #0e9a00;">SNAP</span></span>
                          </td>
                        </tr>
                      </table>
                    </a>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px; color: #0e9a00; background-color: #ebfbe6; padding: 4px 10px; border-radius: 9999px;">
                      Verified Portal
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Email Body Content -->
          <tr>
            <td class="email-content" style="padding: 36px 36px 32px 36px; line-height: 1.6; font-size: 15px; color: #3c475b;">
              ${options.content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="email-footer" style="padding: 28px 36px; background-color: #fafbfc; border-top: 1px solid #e6e9ed; text-align: center;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center" style="padding-bottom: 16px;">
                    <a href="${clientUrl}" style="color: #626a78; font-size: 12px; text-decoration: none; margin: 0 10px; font-weight: 500;">Home</a>
                    <span style="color: #d0d3d9;">•</span>
                    <a href="${clientUrl}/properties" style="color: #626a78; font-size: 12px; text-decoration: none; margin: 0 10px; font-weight: 500;">Properties</a>
                    <span style="color: #d0d3d9;">•</span>
                    <a href="${clientUrl}/contact" style="color: #626a78; font-size: 12px; text-decoration: none; margin: 0 10px; font-weight: 500;">Support</a>
                    <span style="color: #d0d3d9;">•</span>
                    <a href="${clientUrl}/privacy" style="color: #626a78; font-size: 12px; text-decoration: none; margin: 0 10px; font-weight: 500;">Privacy</a>
                    <span style="color: #d0d3d9;">•</span>
                    <a href="${clientUrl}/terms" style="color: #626a78; font-size: 12px; text-decoration: none; margin: 0 10px; font-weight: 500;">Terms</a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-size: 12px; color: #a9afba; line-height: 1.5;">
                    © ${currentYear} Reality Snap. All rights reserved.<br>
                    Hyderabad, Telangana, India.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-size: 11px; color: #a9afba; padding-top: 12px; line-height: 1.4;">
                    This is an automated system notification. If you didn't initiate this request or have questions, please contact our support team.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
        <!--[if (gte mso 9)|(IE)]>
        </td>
        </tr>
        </table>
        <![endif]-->

      </td>
    </tr>
  </table>
</body>
</html>`;
}
