# ✉️ Branded Email Templates & Notification System

This document outlines the architecture, design standards, and comprehensive catalog of transactional HTML emails across the Reality Snap backend platform.

---

## 🎨 Brand Design Tokens & System

All emails sent by the Reality Snap backend use a centralized, responsive HTML table layout ([base-layout.template.ts](file:///e:/Workspace/MAD/Reality-Snap/server/src/utils/email-templates/base-layout.template.ts)) designed for 100% cross-client rendering (Gmail, Apple Mail, Microsoft Outlook, Yahoo, and mobile web/native email clients).

### Core Visual Tokens:
- **Primary Signature Green**: `#0e9a00` (Header logo badge, primary CTA buttons, verified badges)
- **Dark Brand Navy / Headings**: `#0a1f46` (Titles, bold emphasis, OTP digits)
- **Accent Domain Orange**: `#ff5328` (Outbid urgency alerts, action required banners, price drop tags)
- **Backgrounds**: Outer wrapper `#f4f6f9`, Card `#ffffff`, Soft Mint `#f1fff9`, Soft Amber `#fff6f3`
- **Hairline Borders**: `#e6e9ed`
- **Typography**: Clean system font stack (`'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`)
- **Max Width**: `600px` centered with responsive media queries for mobile viewports.

---

## 📦 Directory Structure

All template logic resides in `src/utils/email-templates/`:

```
src/utils/email-templates/
├── base-layout.template.ts   <- Core responsive 600px wrapper (Header, logo, card, footer, escapeHtml)
├── auth.templates.ts         <- OTP, Password Reset, Welcome Onboarding, Security Alerts
├── auction.templates.ts      <- Live Outbid Alert, Bidder Registration Approved, Settlement Notice
├── property.templates.ts     <- Submission Under Review, Approved Live, Rejected, Price Drop, Saved Search
├── lead.templates.ts         <- New Buyer Inquiry, Buyer Confirmation, Marketplace Lead Unlocked
├── payment.templates.ts      <- GST Tax Invoice & Receipt, Tier Upgraded, Subscription Expiring Alert
├── engagement.templates.ts   <- New Rating & Review Notification, Vendor Service Request
├── newsletter.templates.ts   <- Newsletter Welcome Confirmation, Weekly Market Digest
├── support.templates.ts      <- Support Ticket Received & Staff Reply templates
├── admin.templates.ts        <- KYC Approval/Rejection & Agent Verification templates
└── index.ts                  <- Central barrel exports
```

---

## 🚀 Complete Catalog of Available Email Templates

### 1. Authentication & Account Security (`auth.templates.ts`)
- `getPasswordResetEmail({ name, otp, expiresInMinutes })`:
  - Renders large 6-digit OTP code box with dashed emerald border, 10-minute expiry reminder, and safety disclaimer.
- `getVerificationOtpEmail({ name, otp, type, expiresInMinutes })`:
  - Renders user account / phone / email verification code card.
- `getWelcomeUserEmail({ name, email, role })`:
  - Warm onboarding welcome with quick-start guide to Hyderabad verified properties, live auctions, and AI tools.
- `getPasswordChangedSecurityEmail({ name, changeDate, ipAddress, userAgent })`:
  - Immediate security notification with timestamp, IP address, and 1-click support security button.
- `getNewDeviceLoginAlertEmail({ name, loginDate, ipAddress, userAgent, city })`:
  - Suspicious / new device sign-in alert with session management link.

---

### 2. Property Lifecycle & Buyer Match Alerts (`property.templates.ts`)
- `getPropertySubmittedEmail({ ownerName, propertyTitle, propertyId, locality, city })`:
  - Submission confirmation explaining the 24–48 hour moderation review SLA.
- `getPropertyApprovedEmail({ ownerName, propertyTitle, propertyId, price, propertyUrl })`:
  - Celebratory live property announcement with public link and views optimization tips.
- `getPropertyRejectedEmail({ ownerName, propertyTitle, propertyId, reason, editUrl })`:
  - Clear actionable feedback detailing why a listing requires revisions with direct edit link.
- `getPropertyPriceDropAlertEmail({ recipientName, propertyTitle, propertyId, oldPrice, newPrice, locality, propertyUrl })`:
  - Dynamic price reduction alert with previous strikethrough price and total savings calculation.
- `getSavedSearchMatchesEmail({ recipientName, searchTitle, properties, searchUrl })`:
  - Digest grid of up to 3 newly listed matching properties with specs, pricing, and direct view CTAs.

---

### 3. Lead Generation & Pipeline Inquiries (`lead.templates.ts`)
- `getNewLeadReceivedEmail({ recipientName, buyerName, buyerPhone, buyerEmail, propertyTitle, projectTitle, message, inquiryType, leadId })`:
  - High-intent buyer lead notification for property owners, builders, and assigned agents.
- `getBuyerInquiryConfirmationEmail({ buyerName, propertyTitle, projectTitle, agentName, agencyName, agentPhone, agentEmail })`:
  - Inquiry acknowledgment for buyers introducing their authorized representative and contact coordinates.
- `getMarketplaceLeadPurchasedEmail({ agentName, buyerName, buyerPhone, buyerEmail, budget, city, locality, message, leadId })`:
  - Delivery of unmasked contact details and buyer requirements upon unlocking a marketplace lead.

---

### 4. Payments, Invoicing & Subscriptions (`payment.templates.ts`)
- `getPaymentReceiptInvoiceEmail({ recipientName, invoiceNumber, planName, billingCycle, amount, discountAmount, couponCode, transactionId, gateway, gstBreakdown })`:
  - Formal Indian GST Tax Invoice (SAC 998314, CGST 9% + SGST 9% breakdown, transaction reference).
- `getListingTierUpgradedEmail({ ownerName, propertyTitle, propertyId, tier, durationDays, propertyUrl })`:
  - Confirmation of Featured Spotlight / Premium tier activation with boost metrics.
- `getSubscriptionExpiringAlertEmail({ subscriberName, planName, daysRemaining, expirationDate, renewalUrl })`:
  - Expiry warning urging renewal to preserve featured placements and pipeline CRM access.

---

### 5. Live Auctions & Escrow Settlement (`auction.templates.ts`)
- `getAuctionOutbidEmail({ bidderName, auctionTitle, currentHighestBid, auctionId, auctionUrl })`:
  - Real-time outbid urgency notification with INR formatted currency and quick counter-bid CTA.
- `getAuctionRegistrationApprovedEmail({ bidderName, auctionTitle, auctionId, startingBid, startTime, depositAmount, auctionUrl })`:
  - EMD deposit verification confirmation with bidder badge # and auction room link.
- `getAuctionWinnerSettlementEmail({ winnerName, auctionTitle, auctionId, winningBid, reservePrice, emdAdjustmentAmount, settlementDeadlineDays, auctionUrl })`:
  - Winning certificate style settlement notice detailing the 72-hour legal escrow and deed registration timeline.
- `getAuctionOwnerConcludedEmail({ ownerName, auctionTitle, auctionId, winningBid, highestBidderName, totalBidsCount, status, auctionUrl })`:
  - Seller summary upon auction conclusion with winning bid metrics and buyer introduction.

---

### 6. Reviews & Vendor Marketplace (`engagement.templates.ts`)
- `getNewReviewReceivedEmail({ recipientName, reviewerName, rating, reviewTitle, comment, targetType, targetName, reviewId })`:
  - Rating alert (e.g. `★★★★★ (5/5)`) with reviewer excerpt and 1-click reply link.
- `getVendorInquiryEmail({ vendorName, clientName, clientPhone, clientEmail, serviceCategory, projectBudget, message, locality })`:
  - Direct home service / interior design quotation request for partner vendors.

---

### 7. Market Intelligence & Newsletter (`newsletter.templates.ts`)
- `getNewsletterWelcomeEmail({ subscriberEmail, preferences, unsubscribeUrl })`:
  - Subscription confirmation explaining weekly price trends and RERA launch reports.
- `getWeeklyMarketDigestEmail({ subscriberEmail, editionDate, marketHighlights, trendingLocalities, featuredLaunchesUrl, unsubscribeUrl })`:
  - Weekly Hyderabad market briefing with locality price-per-sq.ft. comparison tables and YoY appreciation stats.

---

### 8. Customer Support & Admin Moderation (`support.templates.ts` & `admin.templates.ts`)
- `getNewTicketReceivedEmail`: Support ticket created confirmation.
- `getTicketReplyEmail`: Admin/Agent reply to open ticket.
- `getKycApprovedEmail` / `getKycRejectedEmail`: KYC status updates.
- `getAgentApprovedEmail` / `getAgentRejectedEmail`: Agent verification updates.

---

## 💻 Sending Emails in Services

### Usage Example:
```typescript
import { sendEmail, getPaymentReceiptInvoiceEmail } from '../../utils';

const emailData = getPaymentReceiptInvoiceEmail({
  recipientName: user.name,
  invoiceNumber: 'INV-2026-0089',
  planName: 'gold',
  billingCycle: 'yearly',
  amount: 24999,
  transactionId: 'pay_99881122',
  gateway: 'razorpay',
  gstBreakdown: {
    baseAmount: 21185,
    cgst: 1907,
    sgst: 1907,
    igst: 0,
    totalTax: 3814,
  },
});

sendEmail({
  to: user.email,
  subject: emailData.subject,
  text: emailData.text,
  html: emailData.html,
}).catch(() => {});
```

### Automatic Plain-Text Fallback:
If `html` is omitted in `sendEmail({ to, subject, text })`, the email service automatically converts the plain text paragraphs and line breaks into the branded base layout shell, preventing raw unstyled emails from reaching users.

---

## 🔒 Security Best Practices

1. **XSS Protection**: All user-provided strings (names, messages, reasons) are sanitized through `escapeHtml()` before rendering into HTML templates.
2. **Non-blocking Background Delivery**: All transactional emails in API services are dispatched asynchronously with `.catch(() => {})` so SendGrid network latency or transient errors never fail user HTTP requests or database transactions.
3. **Environment Aware**: When `SENDGRID_API_KEY` is not configured or in dev/test mode, emails are logged safely via Pino logger.
