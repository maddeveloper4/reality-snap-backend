import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Project } from '../../src/modules/project/project.model';
import { Auction } from '../../src/modules/auction/auction.model';
import { Lead } from '../../src/modules/lead/lead.model';
import { Notification } from '../../src/modules/notification/notification.model';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { Conversation, Message } from '../../src/modules/chat/chat.model';
import { Review } from '../../src/modules/review/review.model';
import { Question } from '../../src/modules/qa/qa.model';
import { SupportTicket } from '../../src/modules/support/support.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Article } from '../../src/modules/content/article.model';
import { Advertisement } from '../../src/modules/ad/ad.model';
import { NewsletterSubscription } from '../../src/modules/newsletter/newsletter.model';
import { KYCSubmission } from '../../src/modules/user/kyc.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { AuditLog } from '../../src/modules/admin/audit-log.model';
import { Role } from '../../src/modules/role/role.model';
import { DEFAULT_ROLE_PERMISSIONS } from '../../src/constants/permissions.constant';

describe('E2E: Full-System Filters & Pagination Verification Suite', () => {
  const timestamp = Date.now();

  let adminToken: string;
  let adminId: string;

  let sellerToken: string;
  let sellerId: string;

  let buyerToken: string;
  let buyerId: string;

  let builderToken: string;
  let builderUserId: string;

  let vendorToken: string;
  let vendorUserId: string;

  let testBuilderId: string;
  let testProjectId: string;
  let testPropertyIds: string[] = [];
  let testAuctionId: string;
  let testConversationId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 0. Seed dynamic system roles
    const rolesToSeed = ['admin', 'owner', 'buyer', 'builder', 'vendor'];
    const roleDocs: Record<string, any> = {};
    for (const slug of rolesToSeed) {
      let r = await Role.findOne({ slug });
      if (!r) {
        r = await Role.create({
          name: slug.charAt(0).toUpperCase() + slug.slice(1),
          slug,
          isSystem: true,
          permissions: DEFAULT_ROLE_PERMISSIONS[slug] || (slug === 'admin' ? ['*'] : []),
        });
      }
      roleDocs[slug] = r._id;
    }

    // 1. Create Admin User
    const adminUser = await User.create({
      name: `Admin User ${timestamp}`,
      email: `admin.fp.${timestamp}@test.realitysnap.com`,
      password: 'AdminPassword123!',
      phone: '+919999900001',
      role: roleDocs['admin'],
      isEmailVerified: true,
      isActive: true,
    });
    adminId = adminUser._id.toString();

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: adminUser.email, password: 'AdminPassword123!' });
    adminToken = adminLogin.body.data.accessToken;

    // 2. Create Seller User
    const sellerUser = await User.create({
      name: `Seller User ${timestamp}`,
      email: `seller.fp.${timestamp}@test.realitysnap.com`,
      password: 'SellerPassword123!',
      phone: '+919999900002',
      role: roleDocs['owner'],
      isEmailVerified: true,
      isActive: true,
    });
    sellerId = sellerUser._id.toString();

    const sellerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: sellerUser.email, password: 'SellerPassword123!' });
    sellerToken = sellerLogin.body.data.accessToken;

    // 3. Create Buyer User
    const buyerUser = await User.create({
      name: `Buyer User ${timestamp}`,
      email: `buyer.fp.${timestamp}@test.realitysnap.com`,
      password: 'BuyerPassword123!',
      phone: '+919999900003',
      role: roleDocs['buyer'],
      isEmailVerified: true,
      isActive: true,
    });
    buyerId = buyerUser._id.toString();

    const buyerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: buyerUser.email, password: 'BuyerPassword123!' });
    buyerToken = buyerLogin.body.data.accessToken;

    // 4. Create Builder User
    const builderUser = await User.create({
      name: `Builder User ${timestamp}`,
      email: `builder.fp.${timestamp}@test.realitysnap.com`,
      password: 'BuilderPassword123!',
      phone: '+919999900004',
      role: roleDocs['builder'],
      isEmailVerified: true,
      isActive: true,
    });
    builderUserId = builderUser._id.toString();

    const builderLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: builderUser.email, password: 'BuilderPassword123!' });
    builderToken = builderLogin.body.data.accessToken;

    // 5. Create Vendor User
    const vendorUser = await User.create({
      name: `Vendor User ${timestamp}`,
      email: `vendor.fp.${timestamp}@test.realitysnap.com`,
      password: 'VendorPassword123!',
      phone: '+919999900005',
      role: roleDocs['vendor'],
      isEmailVerified: true,
      isActive: true,
    });
    vendorUserId = vendorUser._id.toString();

    const vendorLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: vendorUser.email, password: 'VendorPassword123!' });
    vendorToken = vendorLogin.body.data.accessToken;

    // 6. Seed Properties (5 items with varied attributes for filter & pagination testing)
    const cities = ['Mumbai', 'Mumbai', 'Bangalore', 'Delhi', 'Mumbai'];
    const localities = ['Bandra West', 'Andheri East', 'Indiranagar', 'Connaught Place', 'Bandra West'];
    const types = ['apartment', 'villa', 'apartment', 'commercial', 'apartment'] as const;
    const statuses = ['available', 'available', 'available', 'sold', 'sold'] as const;
    const prices = [5000000, 15000000, 8000000, 25000000, 6000000];
    const bedroomsList = [2, 4, 3, 0, 2];

    for (let i = 0; i < 5; i++) {
      const prop = await Property.create({
        title: `Pagination Test Property ${i + 1} ${timestamp}`,
        slug: `pagination-test-prop-${i + 1}-${timestamp}`,
        description: `High luxury testing property with index ${i + 1} located in prime locality.`,
        price: prices[i],
        listingType: 'sale',
        propertyType: types[i],
        status: statuses[i],
        owner: sellerUser._id,
        address: {
          locality: localities[i],
          city: cities[i],
          state: 'Maharashtra',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [72.82 + i * 0.01, 18.92 + i * 0.01],
        },
        features: {
          areaSqFt: 1000 + i * 200,
          bedrooms: bedroomsList[i],
          bathrooms: 2,
          furnishing: i % 2 === 0 ? 'fully-furnished' : 'unfurnished',
        },
        amenities: ['Gym', 'Pool'],
        tags: ['pagination', `tag-${i}`],
      });
      testPropertyIds.push(prop._id.toString());
    }

    // 7. Seed Builder & Project
    const builderDoc = await Builder.create({
      name: `Prestige Group ${timestamp}`,
      slug: `prestige-group-${timestamp}`,
      city: 'Bangalore',
      owner: builderUser._id,
      establishedYear: 2000,
      description: 'Top grade real estate conglomerate in South India.',
    });
    testBuilderId = builderDoc._id.toString();

    const projectDoc = await Project.create({
      name: `Prestige Lake Vista ${timestamp}`,
      slug: `prestige-lake-vista-${timestamp}`,
      builder: builderDoc._id,
      description: 'Super-luxury lakeside high-rise apartment condominium.',
      projectType: 'residential',
      status: 'under_construction',
      address: {
        locality: 'Whitefield',
        city: 'Bangalore',
        state: 'Karnataka',
        country: 'India',
      },
      priceRange: { min: 6000000, max: 18000000 },
      unitConfigurations: [
        {
          name: '2BHK Executive',
          minAreaSqFt: 1200,
          maxAreaSqFt: 1400,
          minPrice: 6000000,
          maxPrice: 8500000,
        },
      ],
    });
    testProjectId = projectDoc._id.toString();

    // 8. Seed Auction
    const auctionDoc = await Auction.create({
      auctionId: `AUC-FP-${timestamp}`,
      property: testPropertyIds[0],
      title: `Grand Waterfront Auction ${timestamp}`,
      startingBid: 4000000,
      reservePrice: 5000000,
      minBidIncrement: 100000,
      startTime: new Date(Date.now() - 3600000),
      endTime: new Date(Date.now() + 86400000),
      status: 'active',
      host: sellerUser._id,
    });
    testAuctionId = auctionDoc._id.toString();

    // 9. Seed Leads
    await Lead.create({
      property: testPropertyIds[0],
      name: 'Interested Buyer One',
      email: 'lead1@test.com',
      phone: '+919876543210',
      status: 'new',
      city: 'Mumbai',
      message: 'Looking for a 2BHK unit immediately.',
    });
    await Lead.create({
      property: testPropertyIds[1],
      name: 'Qualified Investor Two',
      email: 'lead2@test.com',
      phone: '+919876543211',
      status: 'qualified',
      city: 'Mumbai',
      isMarketplaceEligible: true,
      price: 15000000,
      message: 'Ready for full cash settlement.',
    });

    // 10. Seed Notifications
    for (let i = 0; i < 4; i++) {
      await Notification.create({
        user: buyerUser._id,
        title: `Test Notification ${i + 1}`,
        message: `Notification update regarding listing ${i + 1}`,
        type: 'property_update',
        isRead: i % 2 === 0,
      });
    }

    // 11. Seed Billing Transactions
    for (let i = 0; i < 3; i++) {
      await Transaction.create({
        user: sellerUser._id,
        razorpayOrderId: `order_fp_${timestamp}_${i}`,
        amount: 2999 + i * 1000,
        currency: 'INR',
        status: 'success',
        purpose: 'subscription',
        gateway: 'razorpay',
      });
    }

    // 12. Seed Chat Conversation & Messages
    const conv = await Conversation.create({
      participants: [buyerUser._id, sellerUser._id],
      property: testPropertyIds[0],
      unreadCounts: new Map([
        [buyerUser._id.toString(), 0],
        [sellerUser._id.toString(), 1],
      ]),
    });
    testConversationId = conv._id.toString();

    for (let i = 0; i < 4; i++) {
      await Message.create({
        conversation: conv._id,
        sender: i % 2 === 0 ? buyerUser._id : sellerUser._id,
        content: `Conversation message test line ${i + 1}`,
        readBy: [buyerUser._id],
      });
    }

    // 13. Seed Review
    await Review.create({
      targetType: 'property',
      targetId: testPropertyIds[0],
      user: buyerUser._id,
      rating: 4,
      title: 'Excellent property construction',
      comment: 'Very spacious and great natural lighting.',
      isVerifiedBuyer: true,
    });

    // 14. Seed QA Questions
    await Question.create({
      targetType: 'builder',
      targetId: builderDoc._id,
      asker: buyerUser._id,
      title: 'What is the tentative possession date for Phase 2?',
      content: 'Can you provide the RERA certified completion date for Phase 2 towers?',
      category: 'possession_timeline',
      status: 'open',
    });

    // 15. Seed Support Tickets
    await SupportTicket.create({
      ticketId: `TCK-FP-${timestamp}`,
      name: 'Buyer Support Query',
      email: buyerUser.email,
      user: buyerUser._id,
      subject: 'Inquiry regarding payment receipt invoice',
      message: 'Need GST breakdown for transaction receipt.',
      category: 'billing',
      priority: 'high',
      status: 'open',
    });

    // 16. Seed Vendor
    await Vendor.create({
      name: `Royal Space Interiors ${timestamp}`,
      slug: `royal-space-interiors-${timestamp}`,
      category: 'interior_design',
      phone: '+919876543299',
      email: `vendor.fp.${timestamp}@test.realitysnap.com`,
      city: 'Mumbai',
      owner: vendorUser._id,
      bookingSlots: [
        { date: '2026-10-01', timeSlot: '10:00 AM - 11:00 AM', status: 'available' },
      ],
    });

    // 17. Seed Content Article
    await Article.create({
      title: `Mumbai Real Estate Market Q3 Insights ${timestamp}`,
      slug: `mumbai-market-insights-${timestamp}`,
      content: 'Detailed quarterly analysis of residential and commercial property values.',
      category: 'market_reports',
      author: adminUser._id,
      status: 'published',
      publishedAt: new Date(),
    });

    // 18. Seed Ad
    await Advertisement.create({
      title: `Hero Banner Ad ${timestamp}`,
      placement: 'hero_banner',
      imageUrl: 'https://example.com/banner.jpg',
      targetUrl: 'https://example.com/project',
      advertiser: sellerUser._id,
      status: 'active',
      startDate: new Date(Date.now() - 3600000),
      endDate: new Date(Date.now() + 86400000),
    });

    // 19. Seed Newsletter
    await NewsletterSubscription.create({
      email: `subscriber.${timestamp}@test.realitysnap.com`,
      status: 'subscribed',
      preferences: ['market_reports'],
    });

    // 20. Seed KYC
    await KYCSubmission.create({
      user: buyerUser._id,
      docType: 'aadhaar',
      docNumberMasked: 'XXXXXXXX9012',
      frontImageUrl: 'https://example.com/id.jpg',
      status: 'pending',
    });

    // 21. Seed Subscription
    await Subscription.create({
      user: sellerUser._id,
      plan: 'gold',
      billingCycle: 'monthly',
      status: 'active',
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 86400000),
    });

    // 22. Seed Audit Log
    await AuditLog.create({
      user: adminUser._id,
      adminUser: adminUser._id,
      action: 'UPDATE_PLATFORM_CONFIG',
      targetType: 'system',
      details: { configKey: 'FEATURE_FLAGS' },
    });
    await AuditLog.create({
      user: adminUser._id,
      adminUser: adminUser._id,
      action: 'CREATE_ROLE',
      targetType: 'system',
      details: { roleName: 'Tester' },
    });
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.clearDatabase();
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // 1. PROPERTY MODULE: FILTERS & PAGINATION
  // =========================================================================
  describe('1. Property Module Filters & Pagination', () => {
    it('should paginate properties with page=1&limit=2 returning standard meta', async () => {
      const res = await request(app).get('/api/v1/properties?page=1&limit=2');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(2);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(2);
      expect(res.body.meta.total).toBeGreaterThanOrEqual(3); // available properties
      expect(res.body.meta.totalPages).toBe(Math.ceil(res.body.meta.total / 2));
    });

    it('should navigate to page 2 without duplicate drift', async () => {
      const page1Res = await request(app).get('/api/v1/properties?page=1&limit=2');
      const page2Res = await request(app).get('/api/v1/properties?page=2&limit=2');

      expect(page2Res.status).toBe(200);
      expect(page2Res.body.data.length).toBeGreaterThanOrEqual(1);

      const page1Ids = page1Res.body.data.map((p: any) => p._id);
      const page2Ids = page2Res.body.data.map((p: any) => p._id);
      const intersection = page1Ids.filter((id: string) => page2Ids.includes(id));
      expect(intersection.length).toBe(0);
    });

    it('should reject negative page and limit=0 with 400 Bad Request via validator', async () => {
      const res = await request(app).get('/api/v1/properties?page=-5&limit=0');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject limit greater than 100 with 400 Bad Request via validator', async () => {
      const res = await request(app).get('/api/v1/properties?page=1&limit=500');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should filter properties by city', async () => {
      const res = await request(app).get('/api/v1/properties?city=Bangalore');
      expect(res.status).toBe(200);
      expect(res.body.data.every((p: any) => p.address.city === 'Bangalore')).toBe(true);
    });

    it('should filter properties by locality and propertyType', async () => {
      const res = await request(app).get('/api/v1/properties?locality=Bandra+West&propertyType=apartment');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.every((p: any) => p.propertyType === 'apartment')).toBe(true);
    });

    it('should filter properties by price range (minPrice & maxPrice)', async () => {
      const res = await request(app).get('/api/v1/properties?minPrice=5000000&maxPrice=10000000');
      expect(res.status).toBe(200);
      expect(res.body.data.every((p: any) => p.price >= 5000000 && p.price <= 10000000)).toBe(true);
    });

    it('should return empty result for mutually exclusive or inverted price filter', async () => {
      const res = await request(app).get('/api/v1/properties?minPrice=90000000&maxPrice=100000');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(0);
      expect(res.body.meta.total).toBe(0);
    });

    it('should paginate seller listings via /my-listings', async () => {
      const res = await request(app)
        .get('/api/v1/properties/my-listings?page=1&limit=2')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(2);
      expect(res.body.meta.total).toBe(5);
    });

    it('should paginate sold properties via /sold endpoint', async () => {
      const res = await request(app).get('/api/v1/properties/sold?page=1&limit=10');
      expect(res.status).toBe(200);
      expect(res.body.data.every((p: any) => p.status === 'sold')).toBe(true);
    });
  });

  // =========================================================================
  // 2. GLOBAL SEARCH MODULE: FILTERS & PAGINATION
  // =========================================================================
  describe('2. Global Search Module Filters & Pagination', () => {
    it('should filter global search by entity type=properties with pagination', async () => {
      const res = await request(app).get(`/api/v1/search?q=Pagination&type=properties&page=1&limit=2`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.properties).toBeDefined();
      expect(res.body.data.properties.length).toBeLessThanOrEqual(2);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(2);
    });

    it('should filter global search by entity type=builders', async () => {
      const res = await request(app).get(`/api/v1/search?q=Prestige&type=builders&page=1&limit=5`);
      expect(res.status).toBe(200);
      expect(res.body.data.builders).toBeDefined();
      expect(res.body.data.builders.length).toBeGreaterThanOrEqual(1);
    });

    it('should execute multi-entity search with safe default limits', async () => {
      const res = await request(app).get(`/api/v1/search?q=Test`);
      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
    });
  });

  // =========================================================================
  // 3. USER & ADMIN USER MANAGEMENT: FILTERS & PAGINATION
  // =========================================================================
  describe('3. User Administration Filters & Pagination', () => {
    it('should paginate admin user catalogue with page=1&limit=2', async () => {
      const res = await request(app)
        .get('/api/v1/users?page=1&limit=2')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.users).toBeDefined();
      expect(res.body.data.users.length).toBe(2);
      expect(res.body.data.pagination).toBeDefined();
      expect(res.body.data.pagination.page).toBe(1);
      expect(res.body.data.pagination.limit).toBe(2);
      expect(res.body.data.pagination.total).toBeGreaterThanOrEqual(5);
    });

    it('should filter users by role=owner (seller)', async () => {
      const res = await request(app)
        .get('/api/v1/users?role=owner&page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.users.every((u: any) => u.role === 'owner')).toBe(true);
    });

    it('should filter users by search text query', async () => {
      const res = await request(app)
        .get(`/api/v1/users?search=${sellerId}&page=1&limit=5`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.users).toBeDefined();
    });
  });

  // =========================================================================
  // 4. BUILDERS & COMMERCIAL PROJECTS: FILTERS & PAGINATION
  // =========================================================================
  describe('4. Builders & Projects Filters & Pagination', () => {
    it('should paginate builders directory with city filter', async () => {
      const res = await request(app).get('/api/v1/builders?city=Bangalore&page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.data.every((b: any) => b.city === 'Bangalore')).toBe(true);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
    });

    it('should paginate builder projects via /builders/:id/projects', async () => {
      const res = await request(app).get(`/api/v1/builders/${testBuilderId}/projects?page=1&limit=5`);
      expect(res.status).toBe(200);
      expect(res.body.data.every((p: any) => p.builder.toString() === testBuilderId)).toBe(true);
    });

    it('should paginate commercial projects with status and projectType filter', async () => {
      const res = await request(app).get(
        '/api/v1/projects?projectType=residential&status=under_construction&page=1&limit=5'
      );
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.every((p: any) => p.projectType === 'residential' && p.status === 'under_construction')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate builder projects via /my-projects', async () => {
      const res = await request(app)
        .get('/api/v1/projects/my-projects?page=1&limit=5')
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });
  });

  // =========================================================================
  // 5. AUCTIONS MODULE: FILTERS & PAGINATION
  // =========================================================================
  describe('5. Auction Module Filters & Pagination', () => {
    it('should paginate active auctions with status=active filter', async () => {
      const res = await request(app).get('/api/v1/auctions?status=active&page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.data.every((a: any) => a.status === 'active')).toBe(true);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
    });

    it('should filter auctions by startingBid range', async () => {
      const res = await request(app).get('/api/v1/auctions?minStartingBid=1000000&maxStartingBid=10000000');
      expect(res.status).toBe(200);
      expect(res.body.data.every((a: any) => a.startingBid >= 1000000 && a.startingBid <= 10000000)).toBe(true);
    });

    it('should paginate host auctions via /my-auctions', async () => {
      const res = await request(app)
        .get('/api/v1/auctions/my-auctions?page=1&limit=5')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate won auctions via /won', async () => {
      const res = await request(app)
        .get('/api/v1/auctions/won?page=1&limit=5')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
    });
  });

  // =========================================================================
  // 6. CRM LEADS & MARKETPLACE: FILTERS & PAGINATION
  // =========================================================================
  describe('6. CRM Leads & Marketplace Filters & Pagination', () => {
    it('should paginate owner leads with status=new filter', async () => {
      const res = await request(app)
        .get('/api/v1/leads?status=new&page=1&limit=5')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.every((l: any) => l.status === 'new')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate marketplace eligible leads with city filter', async () => {
      const res = await request(app)
        .get('/api/v1/leads/marketplace?city=Mumbai&page=1&limit=5')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.every((l: any) => l.city === 'Mumbai')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });
  });

  // =========================================================================
  // 7. NOTIFICATIONS MODULE: PAGINATION
  // =========================================================================
  describe('7. Notifications Module Pagination', () => {
    it('should paginate user notifications with page=1&limit=2', async () => {
      const res = await request(app)
        .get('/api/v1/notifications?page=1&limit=2')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(2);
      expect(res.body.meta.total).toBe(4);
      expect(res.body.meta.totalPages).toBe(2);
    });

    it('should navigate to page 2 of notifications without duplicate records', async () => {
      const page1Res = await request(app)
        .get('/api/v1/notifications?page=1&limit=2')
        .set('Authorization', `Bearer ${buyerToken}`);

      const page2Res = await request(app)
        .get('/api/v1/notifications?page=2&limit=2')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(page2Res.status).toBe(200);
      expect(page2Res.body.data.length).toBe(2);

      const p1Ids = page1Res.body.data.map((n: any) => n._id);
      const p2Ids = page2Res.body.data.map((n: any) => n._id);
      const overlap = p1Ids.filter((id: string) => p2Ids.includes(id));
      expect(overlap.length).toBe(0);
    });
  });

  // =========================================================================
  // 8. PAYMENTS & BILLING HISTORY: PAGINATION
  // =========================================================================
  describe('8. Payment & Billing History Pagination', () => {
    it('should paginate user billing history with page=1&limit=2', async () => {
      const res = await request(app)
        .get('/api/v1/payments/subscription/history?page=1&limit=2')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(2);
      expect(res.body.meta.total).toBe(3);
      expect(res.body.meta.totalPages).toBe(2);
    });

    it('should fetch page 2 of billing history', async () => {
      const res = await request(app)
        .get('/api/v1/payments/subscription/history?page=2&limit=2')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
    });
  });

  // =========================================================================
  // 9. CHAT CONVERSATIONS & MESSAGES: PAGINATION
  // =========================================================================
  describe('9. Chat Module Pagination', () => {
    it('should paginate user conversations list', async () => {
      const res = await request(app)
        .get('/api/v1/chat/conversations?page=1&limit=5')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should paginate messages within a conversation with page=1&limit=2', async () => {
      const res = await request(app)
        .get(`/api/v1/chat/conversations/${testConversationId}/messages?page=1&limit=2`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
    });
  });

  // =========================================================================
  // 10. REVIEWS MODULE: FILTERS & PAGINATION
  // =========================================================================
  describe('10. Reviews Module Filters & Pagination', () => {
    it('should paginate reviews filtered by targetType and targetId', async () => {
      const res = await request(app).get(
        `/api/v1/reviews?targetType=property&targetId=${testPropertyIds[0]}&page=1&limit=5`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.every((r: any) => r.targetType === 'property')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('should return empty review list when filtering by non-existent targetId', async () => {
      const fakeId = new Types.ObjectId().toString();
      const res = await request(app).get(`/api/v1/reviews?targetType=property&targetId=${fakeId}&page=1&limit=5`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(0);
      expect(res.body.meta.total).toBe(0);
    });
  });

  // =========================================================================
  // 11. PUBLIC Q&A MODULE: FILTERS & PAGINATION
  // =========================================================================
  describe('11. Public Q&A Module Filters & Pagination', () => {
    it('should paginate Q&A questions filtered by targetType and targetId', async () => {
      const res = await request(app).get(
        `/api/v1/qa/questions?targetType=builder&targetId=${testBuilderId}&page=1&limit=5`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.every((q: any) => q.targetType === 'builder')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('should filter Q&A questions by category=possession_timeline', async () => {
      const res = await request(app).get(
        `/api/v1/qa/questions?targetType=builder&targetId=${testBuilderId}&category=possession_timeline`
      );

      expect(res.status).toBe(200);
      expect(res.body.data.every((q: any) => q.category === 'possession_timeline')).toBe(true);
    });
  });

  // =========================================================================
  // 12. CUSTOMER SUPPORT TICKETS: FILTERS & PAGINATION
  // =========================================================================
  describe('12. Customer Support Tickets Filters & Pagination', () => {
    it('should paginate user personal tickets via /my-tickets', async () => {
      const res = await request(app)
        .get('/api/v1/support/tickets/my-tickets?page=1&limit=5')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate global admin tickets queue with status and priority filters', async () => {
      const res = await request(app)
        .get('/api/v1/support/admin/tickets?status=open&priority=high&page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.every((t: any) => t.status === 'open' && t.priority === 'high')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate SLA breached tickets via /sla-breached', async () => {
      const res = await request(app)
        .get('/api/v1/support/admin/tickets/sla-breached?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });
  });

  // =========================================================================
  // 13. VENDOR DIRECTORY: FILTERS & PAGINATION
  // =========================================================================
  describe('13. Vendor Directory Filters & Pagination', () => {
    it('should paginate vendors with category and city filters', async () => {
      const res = await request(app).get(
        '/api/v1/vendors?category=interior_design&city=Mumbai&page=1&limit=5'
      );

      expect(res.status).toBe(200);
      expect(res.body.data.every((v: any) => v.category === 'interior_design' && v.city === 'Mumbai')).toBe(true);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
    });

    it('should paginate vendor self listings via /my-listings', async () => {
      const res = await request(app)
        .get('/api/v1/vendors/my-listings?page=1&limit=5')
        .set('Authorization', `Bearer ${vendorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });
  });

  // =========================================================================
  // 14. EDITORIAL CONTENT & ARTICLES: FILTERS & PAGINATION
  // =========================================================================
  describe('14. Editorial Content Filters & Pagination', () => {
    it('should paginate articles with category=market_reports filter', async () => {
      const res = await request(app).get('/api/v1/content?category=market_reports&page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.data.every((a: any) => a.category === 'market_reports')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });
  });

  // =========================================================================
  // 15. MARKETING ADS & CAMPAIGNS: FILTERS & PAGINATION
  // =========================================================================
  describe('15. Marketing Ads Filters & Pagination', () => {
    it('should filter active ads by placement=hero_banner', async () => {
      const res = await request(app).get('/api/v1/ads/active?placement=hero_banner');
      expect(res.status).toBe(200);
      expect(res.body.data.every((ad: any) => ad.placement === 'hero_banner')).toBe(true);
    });

    it('should paginate user ads via /my-ads with status filter', async () => {
      const res = await request(app)
        .get('/api/v1/ads/my-ads?status=active&page=1&limit=5')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.every((ad: any) => ad.status === 'active')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });
  });

  // =========================================================================
  // 16. NEWSLETTER SUBSCRIBERS: PAGINATION
  // =========================================================================
  describe('16. Newsletter Subscribers Pagination', () => {
    it('should paginate platform newsletter subscribers for admin', async () => {
      const res = await request(app)
        .get('/api/v1/newsletter/subscribers?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });
  });

  // =========================================================================
  // 17. ADMIN PLATFORM GOVERNANCE: FILTERS & PAGINATION
  // =========================================================================
  describe('17. Admin Governance Filters & Pagination', () => {
    it('should paginate pending KYC verifications via /admin/kyc/pending', async () => {
      const res = await request(app)
        .get('/api/v1/admin/kyc/pending?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.every((k: any) => k.status === 'pending')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate platform subscriptions via /admin/subscriptions', async () => {
      const res = await request(app)
        .get('/api/v1/admin/subscriptions?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate audit logs via /admin/audit-logs with action filter', async () => {
      const res = await request(app)
        .get('/api/v1/admin/audit-logs?action=UPDATE_PLATFORM_CONFIG&page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data.every((l: any) => l.action === 'UPDATE_PLATFORM_CONFIG')).toBe(true);
      expect(res.body.meta).toBeDefined();
    });

    it('should paginate database backup archives via /admin/backups', async () => {
      const res = await request(app)
        .get('/api/v1/backups?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
    });
  });
});
