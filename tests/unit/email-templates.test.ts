import {
  renderBaseLayout,
  escapeHtml,
  getPasswordResetEmail,
  getVerificationOtpEmail,
  getAuctionOutbidEmail,
  getNewTicketReceivedEmail,
  getTicketReplyEmail,
  getKycApprovedEmail,
  getKycRejectedEmail,
  getAgentApprovedEmail,
  getAgentRejectedEmail,
  getPropertyExpiringAlertEmail,
  getPropertyExpiredEmail,
} from '../../src/utils/email-templates';

describe('Unit: Branded Email Templates', () => {
  describe('Base Layout & Helper', () => {
    it('should escape malicious HTML entities correctly', () => {
      const dirty = '<script>alert("xss & hack")</script>\'';
      const clean = escapeHtml(dirty);
      expect(clean).toBe('&lt;script&gt;alert(&quot;xss &amp; hack&quot;)&lt;/script&gt;&#039;');
    });

    it('should render the base layout with Reality Snap branding and tokens', () => {
      const html = renderBaseLayout({
        title: 'Welcome Email',
        preheader: 'Welcome to Reality Snap',
        content: '<p>Test message content</p>',
      });

      expect(html).toContain('REALITY');
      expect(html).toContain('SNAP');
      expect(html).toContain('#0e9a00'); // Brand green
      expect(html).toContain('#0a1f46'); // Realto navy
      expect(html).toContain('Welcome to Reality Snap');
      expect(html).toContain('<p>Test message content</p>');
      expect(html).toContain('All rights reserved');
    });
  });

  describe('Authentication Templates', () => {
    it('should generate password reset email with formatted OTP and security notices', () => {
      const result = getPasswordResetEmail({
        name: 'John Doe',
        otp: '482910',
        expiresInMinutes: 10,
      });

      expect(result.subject).toContain('Password Reset OTP');
      expect(result.html).toContain('482910');
      expect(result.html).toContain('John Doe');
      expect(result.html).toContain('10 minutes');
      expect(result.text).toContain('482910');
      expect(result.text).toContain('John Doe');
    });

    it('should generate account verification email with 6-digit OTP code', () => {
      const result = getVerificationOtpEmail({
        name: 'Jane Smith',
        otp: '918234',
        type: 'email',
        expiresInMinutes: 10,
      });

      expect(result.subject).toContain('Verification OTP');
      expect(result.html).toContain('918234');
      expect(result.html).toContain('Jane Smith');
      expect(result.html).toContain('EMAIL');
      expect(result.text).toContain('918234');
    });
  });

  describe('Live Auction Templates', () => {
    it('should generate outbid email with formatted currency and CTA button', () => {
      const result = getAuctionOutbidEmail({
        bidderName: 'Aarav Sharma',
        auctionTitle: 'Luxury 3BHK Apartment in Banjara Hills',
        currentHighestBid: 25000000,
        auctionId: 'auc-12345',
      });

      expect(result.subject).toContain('outbid on Reality Snap Live Auction');
      expect(result.html).toContain('Aarav Sharma');
      expect(result.html).toContain('Luxury 3BHK Apartment in Banjara Hills');
      expect(result.html).toContain('2,50,00,000');
      expect(result.html).toContain('#ff5328'); // Accent orange
      expect(result.html).toContain('/auctions/auc-12345');
      expect(result.text).toContain('2,50,00,000');
    });
  });

  describe('Support Templates', () => {
    it('should generate new support ticket received notification email', () => {
      const result = getNewTicketReceivedEmail({
        recipientName: 'Kavita Patel',
        ticketId: 'TKT-987654',
        subject: 'Query regarding property documentation',
        message: 'Could you please clarify the RERA registration document requirements?',
        category: 'legal',
        priority: 'high',
      });

      expect(result.subject).toContain('Support Ticket Received [TKT-987654]');
      expect(result.html).toContain('Kavita Patel');
      expect(result.html).toContain('TKT-987654');
      expect(result.html).toContain('LEGAL');
      expect(result.html).toContain('RERA registration document requirements');
      expect(result.text).toContain('TKT-987654');
    });

    it('should generate staff reply notification email with quoted response', () => {
      const result = getTicketReplyEmail({
        recipientName: 'Kavita Patel',
        ticketId: 'TKT-987654',
        subject: 'Query regarding property documentation',
        senderName: 'Suresh (Senior Compliance Specialist)',
        replyMessage: 'We have verified your RERA certificate. You are good to proceed.',
      });

      expect(result.subject).toContain('Update on Support Ticket [TKT-987654]');
      expect(result.html).toContain('Kavita Patel');
      expect(result.html).toContain('Suresh (Senior Compliance Specialist)');
      expect(result.html).toContain('We have verified your RERA certificate');
      expect(result.text).toContain('We have verified your RERA certificate');
    });
  });

  describe('Admin & Verification Templates', () => {
    it('should generate KYC approved email with feature checklists', () => {
      const result = getKycApprovedEmail({
        name: 'Rahul Reddy',
      });

      expect(result.subject).toContain('KYC Verification Approved');
      expect(result.html).toContain('Rahul Reddy');
      expect(result.html).toContain('Identity Verified');
      expect(result.html).toContain('Unrestricted Live Auction Bidding');
      expect(result.text).toContain('Rahul Reddy');
    });

    it('should generate KYC rejected email with rejection reason', () => {
      const result = getKycRejectedEmail({
        name: 'Rahul Reddy',
        reason: 'Aadhaar card image is blurred and unreadable.',
      });

      expect(result.subject).toContain('KYC Verification Update');
      expect(result.html).toContain('Rahul Reddy');
      expect(result.html).toContain('Aadhaar card image is blurred and unreadable.');
      expect(result.text).toContain('Aadhaar card image is blurred and unreadable.');
    });

    it('should generate Agent approval email with onboarding next steps', () => {
      const result = getAgentApprovedEmail({
        name: 'Vikram Mehta',
        agencyName: 'Mehta Premier Realty',
      });

      expect(result.subject).toContain('Agent Application Approved');
      expect(result.html).toContain('Vikram Mehta');
      expect(result.html).toContain('Mehta Premier Realty');
      expect(result.html).toContain('Publish and manage verified property listings');
      expect(result.text).toContain('Vikram Mehta');
    });

    it('should generate Agent rejection email with corrective guidance', () => {
      const result = getAgentRejectedEmail({
        name: 'Vikram Mehta',
        reason: 'RERA Agent License number is expired.',
      });

      expect(result.subject).toContain('Agent Application Update');
      expect(result.html).toContain('Vikram Mehta');

      expect(result.html).toContain('RERA Agent License number is expired.');
      expect(result.text).toContain('RERA Agent License number is expired.');
    });
  });

  describe('45-Day Property Listing Expiry Templates', () => {
    it('should generate 5-day warning email with days remaining and renewal link', () => {
      const expirationDate = new Date('2026-10-31T00:00:00.000Z');
      const result = getPropertyExpiringAlertEmail({
        ownerName: 'Sunita Rao',
        propertyTitle: 'Sunset Boulevard Villa',
        propertyId: 'prop-987',
        daysRemaining: 5,
        expirationDate,
        renewUrl: 'https://realitysnap.in/dashboard/listings',
      });

      expect(result.subject).toContain('Expires in 5 Days');
      expect(result.html).toContain('Sunita Rao');
      expect(result.html).toContain('Sunset Boulevard Villa');
      expect(result.html).toContain('5 days remaining');
      expect(result.html).toContain('Renew Listing (45 Days)');
      expect(result.text).toContain('Sunset Boulevard Villa');
    });

    it('should generate listing expired email with reactivation CTA', () => {
      const result = getPropertyExpiredEmail({
        ownerName: 'Sunita Rao',
        propertyTitle: 'Sunset Boulevard Villa',
        propertyId: 'prop-987',
        renewUrl: 'https://realitysnap.in/dashboard/listings',
      });

      expect(result.subject).toContain('Your Property Listing Has Expired');
      expect(result.html).toContain('Sunita Rao');
      expect(result.html).toContain('Sunset Boulevard Villa');
      expect(result.html).toContain('45-day active listing period');
      expect(result.html).toContain('Reactivate Listing Now');
      expect(result.text).toContain('expired after 45 days');
    });
  });
});
