import request from 'supertest';
import { Types } from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../../src/app';
import { config } from '../../src/config';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { KYCSubmission } from '../../src/modules/user/kyc.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Article } from '../../src/modules/content/article.model';
import { Advertisement } from '../../src/modules/ad/ad.model';
import { NewsletterSubscription } from '../../src/modules/newsletter/newsletter.model';
import { AdminRole } from '../../src/modules/admin/admin-role.model';
import { AuditLog } from '../../src/modules/admin/audit-log.model';
import { Lead } from '../../src/modules/lead/lead.model';
import { cacheInvalidateNamespace } from '../../src/utils';

function createTestToken(user: any): string {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    },
    config.jwt.secret,
    { expiresIn: '1d' }
  );
}

describe('Vendor Services, Marketing, Admin RBAC & Backups Lifecycle Suite', () => {
  let adminUser: any;
  let adminToken: string;

  let vendorUser: any;
  let vendorToken: string;

  let buyerUser: any;
  let buyerToken: string;

  let advertiserUser: any;
  let advertiserToken: string;

  let staffUser: any;
  let staffToken: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Admin User
    adminUser = await User.create({
      name: 'Governance Admin',
      email: `gov_admin_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'admin',
      isEmailVerified: true,
    });
    adminToken = createTestToken(adminUser);

    // 2. Vendor User with Approved KYC
    vendorUser = await User.create({
      name: 'Premier Craft Interiors',
      email: `craft_vendor_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'vendor',
      isEmailVerified: true,
    });
    vendorToken = createTestToken(vendorUser);

    await KYCSubmission.create({
      user: vendorUser._id,
      docType: 'aadhaar',
      docNumberMasked: 'XXXXXXXX9876',
      frontImageUrl: 'https://example.com/kyc-vendor.jpg',
      status: 'approved',
    });

    // 3. Buyer User
    buyerUser = await User.create({
      name: 'Marketplace Inquiring Buyer',
      email: `market_buyer_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'buyer',
      isEmailVerified: true,
    });
    buyerToken = createTestToken(buyerUser);

    // 4. Advertiser User (Agent)
    advertiserUser = await User.create({
      name: 'Skyline Marketing Agent',
      email: `skyline_ad_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'agent',
      isEmailVerified: true,
    });
    advertiserToken = createTestToken(advertiserUser);

    // 5. Staff Candidate for RBAC Role Assignment
    staffUser = await User.create({
      name: 'Support Operations Staff',
      email: `support_staff_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'buyer',
      isEmailVerified: true,
    });
    staffToken = createTestToken(staffUser);
  }, 60000);

  afterAll(async () => {
    await Vendor.deleteMany({ email: { $regex: /craft_vendor|contact@premiercraft/ } });
    await Article.deleteMany({ title: { $regex: /Hyderabad Real Estate/ } });
    await Advertisement.deleteMany({ title: { $regex: /Skyline Luxury Penthouse/ } });
    await NewsletterSubscription.deleteMany({ email: { $regex: /newsletter_subscriber/ } });
    await AdminRole.deleteMany({ name: { $regex: /Content & Support Specialist/ } });
    await AuditLog.deleteMany({ user: adminUser?._id });
    await Lead.deleteMany({ email: { $regex: /market_buyer|quote_test/ } });
    await KYCSubmission.deleteMany({ user: vendorUser?._id });
    await User.deleteMany({
      _id: { $in: [adminUser?._id, vendorUser?._id, buyerUser?._id, advertiserUser?._id, staffUser?._id] },
    });
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // DOMAIN 1: SYSTEM HEALTH & SERVICE READINESS
  // =========================================================================
  describe('System Health & Operational Readiness', () => {
    it('should return 200 OK with operational health status and database status', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe('healthy');
      expect(res.body.database.healthy).toBe(true);
    });
  });

  // =========================================================================
  // DOMAIN 2: VENDOR SERVICES, CONSULTATION SLOTS & LEADS
  // =========================================================================
  describe('Vendor Services, Consultation Slots & Lead Inquiries', () => {
    let vendorId: string;
    let slotId: string;

    it('should allow verified vendor to create a vendor service profile', async () => {
      const res = await request(app)
        .post('/api/v1/vendors')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Premier Craft Interiors & Architecture',
          category: 'interior_design',
          phone: '+919876543210',
          email: 'contact@premiercraft.com',
          city: 'Hyderabad',
          description: 'Turnkey architectural and interior design solutions for luxury villas.',
          yearsInOperation: 8,
          teamSize: 25,
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Premier Craft Interiors & Architecture');
      expect(res.body.data.category).toBe('interior_design');

      vendorId = res.body.data._id;

      // DB check
      const dbVendor = await Vendor.findById(vendorId);
      expect(dbVendor).not.toBeNull();
      expect(dbVendor?.category).toBe('interior_design');
      expect(dbVendor?.owner?.toString()).toBe(vendorUser._id.toString());
    });

    it('should retrieve vendor categories list', async () => {
      const res = await request(app).get('/api/v1/vendors/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data).toContain('interior_design');
    });

    it('should query vendors filtered by category and city', async () => {
      const res = await request(app).get('/api/v1/vendors?category=interior_design&city=Hyderabad');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const vendors = Array.isArray(res.body.data) ? res.body.data : res.body.data.vendors;
      expect(vendors.some((v: any) => v._id === vendorId)).toBe(true);
    });

    it('should retrieve vendor details by ID', async () => {
      const res = await request(app).get(`/api/v1/vendors/${vendorId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(vendorId);
    });

    it('should allow vendor to add consultation booking slots', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/slots`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          slots: [
            {
              date: '2026-10-20',
              timeSlot: '11:00 AM - 12:00 PM',
            },
          ],
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slots.length).toBeGreaterThanOrEqual(1);

      slotId = res.body.data.slots[0]._id;

      // DB check
      const dbVendor = await Vendor.findById(vendorId);
      const dbSlot = dbVendor?.bookingSlots?.find((s: any) => s._id?.toString() === slotId.toString());
      expect(dbSlot).toBeDefined();
      expect(dbSlot?.timeSlot).toBe('11:00 AM - 12:00 PM');
    });

    it('should allow a buyer to book an available consultation slot', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/book-slot`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          slotId,
          clientName: buyerUser.name,
          clientPhone: '+919988776655',
          clientEmail: buyerUser.email,
          userNotes: 'Consultation needed for new duplex villa floor plan interior design.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.bookedSlot.status).toBe('booked');

      // DB check
      const dbVendor = await Vendor.findById(vendorId);
      const dbSlot = dbVendor?.bookingSlots?.find((s: any) => s._id?.toString() === slotId.toString());
      expect(dbSlot?.status).toBe('booked');
      expect(dbSlot?.clientName).toBe(buyerUser.name);
    });

    it('should allow buyer to request quote, generating a CRM lead', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/quote`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          name: buyerUser.name,
          email: buyerUser.email,
          phone: '+919988776655',
          message: 'Requesting preliminary quotation for 4BHK interior renovation.',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);

      // DB check: lead generated
      const dbLead = await Lead.findOne({ email: buyerUser.email, vendor: vendorId });
      expect(dbLead).not.toBeNull();
      expect(dbLead?.message).toContain('preliminary quotation');
    });

    it('should allow vendor to update their listing profile', async () => {
      const res = await request(app)
        .patch(`/api/v1/vendors/${vendorId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          yearsInOperation: 10,
          description: 'Updated: Award winning turnkey architecture and interior design.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbVendor = await Vendor.findById(vendorId);
      expect(dbVendor?.yearsInOperation).toBe(10);
      expect(dbVendor?.description).toContain('Award winning');
    });

    it('should reject standard buyer from creating a vendor profile (403)', async () => {
      const res = await request(app)
        .post('/api/v1/vendors')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          name: 'Unauthorized Vendor Service',
          category: 'cleaning',
          phone: '+919999999999',
          email: 'unauth@vendor.com',
          city: 'Hyderabad',
        });

      expect(res.status).toBe(403);
    });

    it('should reject vendor profile creation with missing required fields (400)', async () => {
      const res = await request(app)
        .post('/api/v1/vendors')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Incomplete Vendor',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject booking a non-existent slot ID (400 or 404)', async () => {
      const nonExistentSlot = new Types.ObjectId().toString();
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/book-slot`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          slotId: nonExistentSlot,
          clientName: buyerUser.name,
          clientPhone: '+919988776655',
          clientEmail: buyerUser.email,
        });

      expect([400, 404]).toContain(res.status);
    });
  });

  // =========================================================================
  // DOMAIN 3: EDITORIAL CONTENT, MAGAZINE & PUBLISHING PIPELINE
  // =========================================================================
  describe('Editorial Content, Magazine & Publishing Pipeline', () => {
    let articleId: string;
    let articleSlug: string;

    it('should allow admin to create an article draft', async () => {
      const res = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Hyderabad Real Estate Investment Outlook 2026',
          summary: 'In-depth analysis of infrastructure corridors and residential appreciation rates.',
          content: 'Detailed editorial covering Hyderabad growth corridors, Outer Ring Road expansions, and RERA compliance standards for luxury developments.',
          category: 'market_reports',
          status: 'draft',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toContain('Investment Outlook 2026');

      articleId = res.body.data._id;
      articleSlug = res.body.data.slug;

      // DB check
      const dbArticle = await Article.findById(articleId);
      expect(dbArticle).not.toBeNull();
      expect(dbArticle?.status).toBe('draft');
      expect(dbArticle?.category).toBe('market_reports');
    });

    it('should allow admin to publish the article', async () => {
      const res = await request(app)
        .post(`/api/v1/content/${articleId}/publish`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('published');

      // DB check
      const dbArticle = await Article.findById(articleId);
      expect(dbArticle?.status).toBe('published');
      expect(dbArticle?.publishedAt).toBeDefined();
    });

    it('should allow public access to list published articles', async () => {
      const res = await request(app).get('/api/v1/content?category=market_reports');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const articles = Array.isArray(res.body.data) ? res.body.data : res.body.data.articles;
      expect(articles.some((a: any) => a._id === articleId)).toBe(true);
    });

    it('should retrieve article by slug', async () => {
      const res = await request(app).get(`/api/v1/content/${articleSlug}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(articleId);
    });

    it('should allow admin to update article content', async () => {
      const res = await request(app)
        .patch(`/api/v1/content/${articleId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          summary: 'Updated: Comprehensive guide to investment in Financial District & Kokapet.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbArticle = await Article.findById(articleId);
      expect(dbArticle?.summary).toContain('Financial District & Kokapet');
    });

    it('should reject non-admin user from creating an article (403)', async () => {
      const res = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          title: 'Unauthorized Article Submission',
          content: 'This attempt should be rejected by admin RBAC guard.',
          category: 'news',
        });

      expect(res.status).toBe(403);
    });

    it('should reject publishing non-existent article ID (404)', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .post(`/api/v1/content/${nonExistentId}/publish`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should reject article creation with invalid category enum (400)', async () => {
      const res = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Invalid Category Article',
          content: 'Content test with bad category',
          category: 'invalid_category_123',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // DOMAIN 4: MARKETING ADS, A/B TESTING & TRACKING BEACONS
  // =========================================================================
  describe('Marketing Ads, A/B Testing & Tracking Beacons', () => {
    let adId: string;

    it('should allow advertiser to create an ad campaign with A/B creative variants', async () => {
      const startDate = new Date(Date.now() - 60000);
      const endDate = new Date(Date.now() + 86400000 * 30); // 30 days ahead

      const res = await request(app)
        .post('/api/v1/ads')
        .set('Authorization', `Bearer ${advertiserToken}`)
        .send({
          title: 'Skyline Luxury Penthouse Launch Campaign',
          placement: 'hero_banner',
          imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9',
          targetUrl: 'https://realitysnap.test/penthouse-launch',
          targetCities: ['Hyderabad'],
          budget: {
            totalBudget: 25000,
            dailyBudget: 1000,
            costPerClick: 5,
            costPerImpression: 0.1,
          },
          creatives: [
            {
              title: 'Variant A - Sunset Deck',
              imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9',
              targetUrl: 'https://realitysnap.test/penthouse-launch?variant=a',
              weight: 50,
              tag: 'Sunset View',
            },
          ],
          isABTestEnabled: true,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toContain('Skyline Luxury Penthouse');

      adId = res.body.data._id;

      // DB check
      const dbAd = await Advertisement.findById(adId);
      expect(dbAd).not.toBeNull();
      expect(dbAd?.placement).toBe('hero_banner');
      expect(dbAd?.status).toBe('active');
    });

    it('should query active ads for public placement', async () => {
      await cacheInvalidateNamespace('ad:active');
      const res = await request(app).get('/api/v1/ads/active?placement=hero_banner&city=Hyderabad');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const ads = Array.isArray(res.body.data) ? res.body.data : res.body.data.ads;
      expect(ads.some((a: any) => (a._id?.toString() || a.id?.toString()) === adId.toString())).toBe(true);
    });

    it('should record an impression beacon on the ad', async () => {
      const res = await request(app).post(`/api/v1/ads/${adId}/impression`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbAd = await Advertisement.findById(adId);
      expect(dbAd?.impressions).toBeGreaterThanOrEqual(1);
    });

    it('should record a click beacon on the ad', async () => {
      const res = await request(app).post(`/api/v1/ads/${adId}/click`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbAd = await Advertisement.findById(adId);
      expect(dbAd?.clicks).toBeGreaterThanOrEqual(1);
    });

    it('should retrieve ad analytics for the advertiser', async () => {
      const res = await request(app)
        .get(`/api/v1/ads/${adId}/analytics`)
        .set('Authorization', `Bearer ${advertiserToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should allow advertiser to update ad campaign status (pause campaign)', async () => {
      const res = await request(app)
        .patch(`/api/v1/ads/${adId}/status`)
        .set('Authorization', `Bearer ${advertiserToken}`)
        .send({
          status: 'paused',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbAd = await Advertisement.findById(adId);
      expect(dbAd?.status).toBe('paused');
    });

    it('should reject unauthenticated ad creation (401)', async () => {
      const res = await request(app).post('/api/v1/ads').send({
        title: 'Unauthenticated Ad Attempt',
      });

      expect(res.status).toBe(401);
    });

    it('should reject ad campaign creation where endDate is before startDate (400)', async () => {
      const now = Date.now();
      const res = await request(app)
        .post('/api/v1/ads')
        .set('Authorization', `Bearer ${advertiserToken}`)
        .send({
          title: 'Inverted Date Campaign Test',
          placement: 'hero_banner',
          imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9',
          targetUrl: 'https://realitysnap.test/invalid-dates',
          startDate: new Date(now + 86400000).toISOString(),
          endDate: new Date(now - 86400000).toISOString(),
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject ad campaign creation with negative budget (400)', async () => {
      const res = await request(app)
        .post('/api/v1/ads')
        .set('Authorization', `Bearer ${advertiserToken}`)
        .send({
          title: 'Negative Budget Campaign Test',
          placement: 'hero_banner',
          imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9',
          targetUrl: 'https://realitysnap.test/negative-budget',
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 86400000).toISOString(),
          budget: {
            totalBudget: -5000,
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // DOMAIN 5: NEWSLETTER SUBSCRIPTIONS & PUBLIC ENGAGEMENT
  // =========================================================================
  describe('Newsletter Subscriptions & Public Engagement', () => {
    const subscriberEmail = `newsletter_subscriber_${Date.now()}@example.com`;

    it('should allow public user to subscribe to the newsletter', async () => {
      const res = await request(app)
        .post('/api/v1/newsletter/subscribe')
        .send({
          email: subscriberEmail,
          preferences: ['magazine', 'market_reports'],
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe(subscriberEmail);
      expect(res.body.data.status).toBe('subscribed');

      // DB check
      const dbSub = await NewsletterSubscription.findOne({ email: subscriberEmail });
      expect(dbSub).not.toBeNull();
      expect(dbSub?.status).toBe('subscribed');
    });

    it('should allow admin to list newsletter subscribers', async () => {
      const res = await request(app)
        .get('/api/v1/newsletter/subscribers')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const subscribers = Array.isArray(res.body.data) ? res.body.data : res.body.data.subscribers;
      expect(subscribers.some((s: any) => s.email === subscriberEmail)).toBe(true);
    });

    it('should allow subscriber to unsubscribe', async () => {
      const res = await request(app)
        .post('/api/v1/newsletter/unsubscribe')
        .send({
          email: subscriberEmail,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('unsubscribed');

      const dbSub = await NewsletterSubscription.findOne({ email: subscriberEmail });
      expect(dbSub?.status).toBe('unsubscribed');
    });
  });

  // =========================================================================
  // DOMAIN 6: ADMIN GOVERNANCE, RBAC ROLES & BACKUPS
  // =========================================================================
  describe('Admin Governance, Granular RBAC Roles & System Backups', () => {
    let createdRoleId: string;

    it('should allow admin to retrieve dashboard aggregate statistics', async () => {
      const res = await request(app)
        .get('/api/v1/admin/dashboard-stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalUsers).toBeGreaterThanOrEqual(1);
    });

    it('should allow admin to create a granular custom RBAC role', async () => {
      const res = await request(app)
        .post('/api/v1/admin/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Content & Support Specialist',
          description: 'Permission to manage magazine articles and handle customer support tickets.',
          permissions: {
            content: {
              manageArticles: true,
              manageBanners: false,
              manageSEO: false,
            },
            support: {
              viewTickets: true,
              replyTickets: true,
              escalateTickets: false,
            },
          },
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Content & Support Specialist');

      createdRoleId = res.body.data._id;

      // DB check
      const dbRole = await AdminRole.findById(createdRoleId);
      expect(dbRole).not.toBeNull();
      expect(dbRole?.permissions.content?.manageArticles).toBe(true);
    });

    it('should allow admin to list RBAC roles', async () => {
      const res = await request(app)
        .get('/api/v1/admin/roles')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const roles = Array.isArray(res.body.data) ? res.body.data : res.body.data.roles;
      expect(roles.some((r: any) => r._id === createdRoleId)).toBe(true);
    });

    it('should allow admin to assign role to a staff user and verify audit log', async () => {
      const res = await request(app)
        .post(`/api/v1/admin/users/${staffUser._id}/assign-role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          roleId: createdRoleId,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('admin');

      // DB check: user elevated
      const updatedStaff = await User.findById(staffUser._id);
      expect(updatedStaff?.role).toBe('admin');

      // DB check: audit log recorded
      const auditEntry = await AuditLog.findOne({
        user: adminUser._id,
        action: 'ASSIGN_ADMIN_ROLE',
      });
      expect(auditEntry).not.toBeNull();
      expect(auditEntry?.details?.targetUserId?.toString()).toBe(staffUser._id.toString());
    });

    it('should allow admin to export user data', async () => {
      const res = await request(app)
        .get('/api/v1/admin/export?type=users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should allow admin to list backup archives and storage metrics', async () => {
      const res = await request(app)
        .get('/api/v1/backups')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.storageDriver).toBeDefined();
    });

    it('should reject standard buyer from accessing admin dashboard stats (403)', async () => {
      const res = await request(app)
        .get('/api/v1/admin/dashboard-stats')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(403);
    });

    it('should reject assigning a non-existent role ID (404)', async () => {
      const nonExistentRoleId = new Types.ObjectId().toString();
      const res = await request(app)
        .post(`/api/v1/admin/users/${staffUser._id}/assign-role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          roleId: nonExistentRoleId,
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should reject non-admin from creating custom RBAC roles (403)', async () => {
      const res = await request(app)
        .post('/api/v1/admin/roles')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          name: 'Unauthorized Hacker Role',
          permissions: { content: { manageArticles: true } },
        });

      expect(res.status).toBe(403);
    });

    it('should reject non-admin from accessing backup archives (403)', async () => {
      const res = await request(app)
        .get('/api/v1/backups')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(403);
    });
  });
});
