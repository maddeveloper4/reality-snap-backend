import {
  getPropertySubmittedEmail,
  getPropertyApprovedEmail,
  getPropertyRejectedEmail,
  getPropertyPriceDropAlertEmail,
  getSavedSearchMatchesEmail,
  getNewLeadReceivedEmail,
  getBuyerInquiryConfirmationEmail,
  getMarketplaceLeadPurchasedEmail,
  getPaymentReceiptInvoiceEmail,
  getListingTierUpgradedEmail,
  getSubscriptionExpiringAlertEmail,
  getAuctionRegistrationApprovedEmail,
  getAuctionWinnerSettlementEmail,
  getAuctionOwnerConcludedEmail,
  getWelcomeUserEmail,
  getPasswordChangedSecurityEmail,
  getNewDeviceLoginAlertEmail,
  getNewReviewReceivedEmail,
  getVendorInquiryEmail,
  getNewsletterWelcomeEmail,
  getWeeklyMarketDigestEmail,
} from '../../src/utils/email-templates';

describe('Unit: Expanded Branded Email Templates Suite', () => {
  describe('Property Lifecycle & Alerts Suite', () => {
    it('should generate property submitted review email', () => {
      const email = getPropertySubmittedEmail({
        ownerName: 'Vikram Reddy',
        propertyTitle: 'Gated Villa in Kokapet',
        propertyId: 'prop-101',
        locality: 'Kokapet',
        city: 'Hyderabad',
      });

      expect(email.subject).toContain('Property Submission Received');
      expect(email.html).toContain('Vikram Reddy');
      expect(email.html).toContain('Gated Villa in Kokapet');
      expect(email.html).toContain('24 to 48 Business Hours');
      expect(email.text).toContain('Gated Villa in Kokapet');
    });

    it('should generate property approved email with live link', () => {
      const email = getPropertyApprovedEmail({
        ownerName: 'Ananya Rao',
        propertyTitle: 'Luxury 4BHK Penthouse in Jubilee Hills',
        propertyId: 'prop-102',
        price: 45000000,
      });

      expect(email.subject).toContain('Your Property is Live');
      expect(email.html).toContain('Ananya Rao');
      expect(email.html).toContain('4,50,00,000');
      expect(email.html).toContain('/properties/prop-102');
      expect(email.text).toContain('Luxury 4BHK Penthouse');
    });

    it('should generate property rejected email with reason', () => {
      const email = getPropertyRejectedEmail({
        ownerName: 'Ramesh Gupta',
        propertyTitle: 'Commercial Office Space in Hitec City',
        propertyId: 'prop-103',
        reason: 'Ownership title deed unclear. Please re-upload clear mutation extract.',
      });

      expect(email.subject).toContain('Action Required');
      expect(email.html).toContain('Ramesh Gupta');
      expect(email.html).toContain('Ownership title deed unclear');
      expect(email.html).toContain('Edit & Resubmit Listing');
      expect(email.text).toContain('Commercial Office Space in Hitec City');
    });


    it('should generate price drop alert email with savings calculation', () => {
      const email = getPropertyPriceDropAlertEmail({
        recipientName: 'Sneha Roy',
        propertyTitle: 'High-Rise 3BHK in Gachibowli',
        propertyId: 'prop-104',
        oldPrice: 15000000,
        newPrice: 13500000,
        locality: 'Gachibowli',
      });

      expect(email.subject).toContain('Price Drop Alert');
      expect(email.subject).toContain('15,00,000');
      expect(email.html).toContain('1,35,00,000');
      expect(email.html).toContain('1,50,00,000');
      expect(email.html).toContain('You save ₹15,00,000');
      expect(email.text).toContain('/properties/prop-104');
    });

    it('should generate saved search matches digest email', () => {
      const email = getSavedSearchMatchesEmail({
        recipientName: 'Arjun Das',
        searchTitle: 'Kokapet Luxury 3BHK',
        properties: [
          {
            id: 'p-1',
            title: 'My Home Bhooja 3BHK',
            price: 28000000,
            bedrooms: 3,
            areaSqft: 2600,
            locality: 'Hitec City',
          },
          {
            id: 'p-2',
            title: 'Jayabheri The Peak 4BHK',
            price: 35000000,
            bedrooms: 4,
            areaSqft: 3200,
            locality: 'Kokapet',
          },
        ],
      });

      expect(email.subject).toContain('2 New Properties Matching');
      expect(email.html).toContain('My Home Bhooja');
      expect(email.html).toContain('Jayabheri The Peak');
      expect(email.html).toContain('2,80,00,000');
      expect(email.text).toContain('Kokapet Luxury 3BHK');
    });
  });

  describe('Lead Management & Inquiries Suite', () => {
    it('should generate new lead received email for seller/agent', () => {
      const email = getNewLeadReceivedEmail({
        recipientName: 'Builder Team',
        buyerName: 'Pooja Hegde',
        buyerPhone: '+91 9876543210',
        buyerEmail: 'pooja@example.com',
        propertyTitle: 'Prestige High Fields Flat',
        message: 'I want to schedule a site inspection this Saturday.',
        inquiryType: 'SITE_VISIT',
        leadId: 'lead-889',
      });

      expect(email.subject).toContain('New High-Intent Lead');
      expect(email.html).toContain('Pooja Hegde');
      expect(email.html).toContain('+91 9876543210');
      expect(email.html).toContain('Prestige High Fields Flat');
      expect(email.html).toContain('SITE_VISIT');
      expect(email.html).toContain('pooja@example.com');
      expect(email.text).toContain('+91 9876543210');
    });


    it('should generate buyer inquiry confirmation email', () => {
      const email = getBuyerInquiryConfirmationEmail({
        buyerName: 'Rahul Verma',
        propertyTitle: 'Rajapushpa Atria Villa',
        agentName: 'Suresh Realtor',
        agencyName: 'Prime Hyderabad Estates',
        agentPhone: '+91 9123456789',
      });

      expect(email.subject).toContain('Inquiry Sent');
      expect(email.html).toContain('Rahul Verma');
      expect(email.html).toContain('Suresh Realtor');
      expect(email.html).toContain('Prime Hyderabad Estates');
      expect(email.text).toContain('Rajapushpa Atria Villa');
    });

    it('should generate marketplace lead purchased email with unmasked info', () => {
      const email = getMarketplaceLeadPurchasedEmail({
        agentName: 'Kiran Estate Agent',
        buyerName: 'Deepak Sharma',
        buyerPhone: '+91 9988776655',
        buyerEmail: 'deepak@example.com',
        budget: 18000000,
        city: 'Hyderabad',
        locality: 'Nanakramguda',
        message: 'Looking for ready-to-move 3BHK near Financial District.',
        leadId: 'lead-999',
      });

      expect(email.subject).toContain('Lead Unlocked: Contact Details');
      expect(email.html).toContain('Deepak Sharma');
      expect(email.html).toContain('+91 9988776655');
      expect(email.html).toContain('1,80,00,000');
      expect(email.html).toContain('Nanakramguda');
      expect(email.text).toContain('lead-999');
    });
  });

  describe('Payment & Billing Suite', () => {
    it('should generate GST tax invoice and payment receipt email', () => {
      const email = getPaymentReceiptInvoiceEmail({
        recipientName: 'Prestige Builders Ltd',
        invoiceNumber: 'INV-2026-0042',
        planName: 'platinum',
        billingCycle: 'yearly',
        amount: 29499,
        transactionId: 'pay_99887766',
        gateway: 'razorpay',
        gstBreakdown: {
          baseAmount: 24999,
          cgst: 2250,
          sgst: 2250,
          igst: 0,
          totalTax: 4500,
        },
      });

      expect(email.subject).toContain('Payment Receipt & Tax Invoice [INV-2026-0042]');
      expect(email.html).toContain('Prestige Builders Ltd');
      expect(email.html).toContain('INV-2026-0042');
      expect(email.html).toContain('PLATINUM Plan (yearly)');
      expect(email.html).toContain('29,499');
      expect(email.html).toContain('SAC 998314');
      expect(email.html).toContain('4,500');
      expect(email.text).toContain('pay_99887766');
    });

    it('should generate listing tier upgraded email', () => {
      const email = getListingTierUpgradedEmail({
        ownerName: 'Sunita Mehra',
        propertyTitle: 'Lake View Villa in Tellapur',
        propertyId: 'prop-888',
        tier: 'premium',
      });

      expect(email.subject).toContain('Upgraded');
      expect(email.html).toContain('Sunita Mehra');
      expect(email.html).toContain('Platinum Spotlight');
      expect(email.html).toContain('Lake View Villa in Tellapur');
      expect(email.text).toContain('/properties/prop-888');
    });

    it('should generate subscription expiring alert email', () => {
      const email = getSubscriptionExpiringAlertEmail({
        subscriberName: 'Apex Realty',
        planName: 'gold',
        daysRemaining: 3,
        expirationDate: new Date('2026-09-01'),
      });

      expect(email.subject).toContain('Subscription Expiring in 3 Days');
      expect(email.html).toContain('Apex Realty');
      expect(email.html).toContain('GOLD');
      expect(email.html).toContain('3 days remaining');
      expect(email.text).toContain('Renew now');
    });
  });

  describe('Live Auction Settlement & Registration Suite', () => {
    it('should generate auction registration approved email', () => {
      const email = getAuctionRegistrationApprovedEmail({
        bidderName: 'Harish Kumar',
        auctionTitle: 'Distressed Penthouse in Banjara Hills',
        auctionId: 'auc-777',
        startingBid: 20000000,
        startTime: new Date('2026-09-05T10:00:00Z'),
        depositAmount: 500000,
      });

      expect(email.subject).toContain('Registration Approved for Live Auction');
      expect(email.html).toContain('Harish Kumar');
      expect(email.html).toContain('2,00,00,000');
      expect(email.html).toContain('5,00,000');
      expect(email.html).toContain('/auctions/auc-777');
      expect(email.text).toContain('Distressed Penthouse');
    });

    it('should generate auction winner settlement certificate email', () => {
      const email = getAuctionWinnerSettlementEmail({
        winnerName: 'Divya Agarwal',
        auctionTitle: 'Prime Commercial Plot in Financial District',
        auctionId: 'auc-888',
        winningBid: 85000000,
        reservePrice: 75000000,
      });

      expect(email.subject).toContain('CONGRATULATIONS! You Won the Live Auction');
      expect(email.html).toContain('Divya Agarwal');
      expect(email.html).toContain('8,50,00,000');
      expect(email.html).toContain('72-Hour Settlement Timeline');
      expect(email.text).toContain('Prime Commercial Plot');
    });

    it('should generate auction owner concluded email', () => {
      const email = getAuctionOwnerConcludedEmail({
        ownerName: 'City Holdings Pvt Ltd',
        auctionTitle: 'Luxury 4BHK Sky Villa',
        auctionId: 'auc-999',
        winningBid: 42000000,
        highestBidderName: 'Sanjay Dutt',
        totalBidsCount: 28,
        status: 'completed',
      });

      expect(email.subject).toContain('Live Auction Concluded');
      expect(email.html).toContain('City Holdings Pvt Ltd');
      expect(email.html).toContain('4,20,00,000');
      expect(email.html).toContain('Sanjay Dutt');
      expect(email.html).toContain('28 bids');
      expect(email.text).toContain('Luxury 4BHK Sky Villa');
    });
  });

  describe('Account Security & Onboarding Suite', () => {
    it('should generate welcome onboarding email', () => {
      const email = getWelcomeUserEmail({
        name: 'Manoj Bajpayee',
        email: 'manoj@example.com',
        role: 'buyer',
      });

      expect(email.subject).toContain('Welcome to Reality Snap');
      expect(email.html).toContain('Manoj Bajpayee');
      expect(email.html).toContain('Gachibowli, Kondapur, Kokapet');
      expect(email.html).toContain('AI Valuation');
      expect(email.text).toContain('/properties');
    });

    it('should generate password changed security notification email', () => {
      const email = getPasswordChangedSecurityEmail({
        name: 'Naveen Polishetty',
        changeDate: new Date(),
        ipAddress: '49.207.210.12',
      });

      expect(email.subject).toContain('Security Alert: Your Reality Snap Password Was Changed');
      expect(email.html).toContain('Naveen Polishetty');
      expect(email.html).toContain('49.207.210.12');
      expect(email.html).toContain("Didn't make this change?");
      expect(email.text).toContain('/contact');
    });

    it('should generate new device login alert email', () => {
      const email = getNewDeviceLoginAlertEmail({
        name: 'Samantha Ruth',
        ipAddress: '157.48.92.10',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4)',
        city: 'Hyderabad, India',
      });

      expect(email.subject).toContain('Security Alert: New Sign-in to Your Reality Snap Account');
      expect(email.html).toContain('Samantha Ruth');
      expect(email.html).toContain('157.48.92.10');
      expect(email.html).toContain('iPhone');
      expect(email.html).toContain('Hyderabad, India');
      expect(email.text).toContain('/dashboard/security');
    });
  });

  describe('Reviews & Vendor Marketplace Suite', () => {
    it('should generate new review received notification email', () => {
      const email = getNewReviewReceivedEmail({
        recipientName: 'Studio Arch Designs',
        reviewerName: 'Varun Tej',
        rating: 5,
        reviewTitle: 'Exemplary Interior Design Service',
        comment: 'Transformed our 3BHK flat into a modern luxury oasis. Highly recommended!',
        targetType: 'vendor',
        targetName: 'Studio Arch Designs',
      });

      expect(email.subject).toContain('5-Star Review Received');
      expect(email.html).toContain('Studio Arch Designs');
      expect(email.html).toContain('Varun Tej');
      expect(email.html).toContain('★★★★★');
      expect(email.html).toContain('Exemplary Interior Design Service');
      expect(email.text).toContain('Reply to review');
    });

    it('should generate vendor service inquiry email', () => {
      const email = getVendorInquiryEmail({
        vendorName: 'Hyderabad Home Loan Partners',
        clientName: 'Nitin Gadkari',
        clientPhone: '+91 9888877777',
        clientEmail: 'nitin@example.com',
        serviceCategory: 'Home Loans & Mortgage',
        projectBudget: '₹1.5 Crore Property Purchase',
        message: 'Looking for best floating interest rate and instant pre-approval.',
        locality: 'Madhapur',
      });

      expect(email.subject).toContain('New Service Request: Home Loans & Mortgage');
      expect(email.html).toContain('Hyderabad Home Loan Partners');
      expect(email.html).toContain('Nitin Gadkari');
      expect(email.html).toContain('+91 9888877777');
      expect(email.html).toContain('Madhapur');
      expect(email.text).toContain('/dashboard');
    });
  });


  describe('Newsletter & Market Intelligence Suite', () => {
    it('should generate newsletter welcome confirmation email', () => {
      const email = getNewsletterWelcomeEmail({
        subscriberEmail: 'investor@capital.com',
        preferences: ['magazine', 'market_updates', 'luxury_launches'],
      });

      expect(email.subject).toContain('Welcome to Reality Snap Market Intelligence');
      expect(email.html).toContain('investor@capital.com');
      expect(email.html).toContain('Weekly Locality Price-Per-Sqft');
      expect(email.html).toContain('magazine');
      expect(email.text).toContain('/newsletter/unsubscribe');
    });

    it('should generate weekly Hyderabad market digest email', () => {
      const email = getWeeklyMarketDigestEmail({
        subscriberEmail: 'buyer@realestate.in',
        editionDate: 'August 2026',
        marketHighlights: [
          'Kokapet prices surge 18.5% YoY reaching ₹12,500/sq.ft.',
          'Over 4,200 new luxury units launched across Neopolis corridor.',
        ],
        trendingLocalities: [
          {
            locality: 'Kokapet',
            avgPricePerSqft: '₹12,500',
            growthPercentage: '18.5%',
            trending: 'up',
          },
          {
            locality: 'Gachibowli',
            avgPricePerSqft: '₹10,200',
            growthPercentage: '14.2%',
            trending: 'up',
          },
        ],
      });

      expect(email.subject).toContain('Hyderabad Real Estate Intelligence: August 2026');
      expect(email.html).toContain('Kokapet prices surge 18.5%');
      expect(email.html).toContain('₹12,500');
      expect(email.html).toContain('+18.5% YoY');
      expect(email.text).toContain('August 2026');
    });
  });
});
