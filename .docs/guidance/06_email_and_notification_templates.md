# ✉️ Branded Email Templates & Notification System

This document outlines the architecture, design standards, and implementation guidelines for transactional HTML emails across the Reality Snap backend server.

---

## 🎨 Brand Design Tokens & System

All emails sent by the Reality Snap backend use a centralized, responsive HTML table layout ([base-layout.template.ts](file:///e:/Workspace/MAD/Reality-Snap/server/src/utils/email-templates/base-layout.template.ts)) designed for 100% cross-client rendering (Gmail, Apple Mail, Microsoft Outlook, Yahoo, and mobile web/native email clients).

### Core Visual Tokens:
- **Primary Brand Green**: `#0e9a00` (Logo badge, primary CTA buttons, verified badges)
- **Dark Brand Navy / Headings**: `#0a1f46` (Titles, bold emphasis, OTP digits)
- **Accent Domain Orange**: `#ff5328` (Outbid urgency alerts, action required banners)
- **Backgrounds**: Outer wrapper `#f4f6f9`, Card `#ffffff`, Soft Mint `#f1fff9`, Soft Amber `#fff6f3`
- **Hairline Borders**: `#e6e9ed`
- **Max Width**: `600px` centered with responsive media queries for mobile viewports.

---

## 📦 Directory Structure

All template logic resides in `src/utils/email-templates/`:

```
src/utils/email-templates/
├── base-layout.template.ts   <- Core wrapper (Header, logo, card frame, footer links, XSS escaping)
├── auth.templates.ts         <- Password Reset OTP & Verification OTP templates
├── auction.templates.ts      <- Live Auction Outbid Alert template
├── support.templates.ts      <- Support Ticket Received & Staff Reply templates
├── admin.templates.ts        <- KYC Approval/Rejection & Agent Verification templates
└── index.ts                  <- Barrel exports for clean utility imports
```

---

## 🚀 Available Email Templates

### 1. Authentication
- `getPasswordResetEmail({ name, otp, expiresInMinutes })`:
  - Renders large 6-digit OTP code box with dashed emerald border, 10-minute expiry reminder, and safety disclaimer.
- `getVerificationOtpEmail({ name, otp, type, expiresInMinutes })`:
  - Renders user account / phone / email verification code card.

### 2. Live Auctions
- `getAuctionOutbidEmail({ bidderName, auctionTitle, currentHighestBid, auctionId, auctionUrl })`:
  - Highlights outbid status with high-urgency orange banner (`#ff5328`), formats bid in INR (`₹2,50,00,000`), and provides a **"Place Counter Bid Now"** action button.

### 3. Customer Support
- `getNewTicketReceivedEmail({ recipientName, ticketId, subject, message, category, priority, ticketUrl })`:
  - Confirms ticket generation (`#TKT-...`), displays quoted query summary, and links to status tracking.
- `getTicketReplyEmail({ recipientName, ticketId, subject, senderName, replyMessage, ticketUrl })`:
  - Alerts customer when support staff responds, quoting the staff reply and providing a link to view/reply.

### 4. Admin, KYC & Agent Verifications
- `getKycApprovedEmail({ name, dashboardUrl })`:
  - Celebratory confirmation with feature checklist (unrestricted live bidding, verified badge).
- `getKycRejectedEmail({ name, reason, resubmitUrl })`:
  - Clear rejection reason banner and direct link to re-upload clear identity documents.
- `getAgentApprovedEmail({ name, agencyName, dashboardUrl })`:
  - Welcoming message and onboarding next steps for verified agents and agencies.
- `getAgentRejectedEmail({ name, reason, resubmitUrl })`:
  - Verification feedback with reason and profile update link.

---

## 💻 Sending Emails in Services

### Usage Example:
```typescript
import { sendEmail, getPasswordResetEmail } from '../../utils';

const emailData = getPasswordResetEmail({
  name: user.name,
  otp: otpCode,
  expiresInMinutes: 10,
});

await sendEmail({
  to: user.email,
  subject: emailData.subject,
  text: emailData.text,
  html: emailData.html,
});
```

### Automatic Plain-Text Fallback:
If `html` is omitted in `sendEmail({ to, subject, text })`, the email service automatically converts the plain text paragraphs and line breaks into the branded base layout shell, preventing raw unstyled emails from reaching users.

---

## 🔒 Security Best Practices

1. **XSS Protection**: All user-provided strings (names, messages, reasons) are filtered through `escapeHtml()` before rendering into HTML templates.
2. **Non-blocking Execution**: In non-critical background paths (e.g. outbid notifications, support updates), email promises are handled with `.catch(() => {})` or logger fallback to ensure failures never crash the main API execution or roll back successful database transactions.
3. **Environment Aware**: When `SENDGRID_API_KEY` is not configured or in dev/test mode, emails are logged safely via Pino logger.
