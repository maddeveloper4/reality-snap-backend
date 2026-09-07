import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Lead } from '../../src/modules/lead/lead.model';
import { LeadWebhook } from '../../src/modules/lead/lead-webhook.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { Transaction } from '../../src/modules/payment/transaction.model';

describe('E2E: CRM Leads, Webhooks & Pipeline Lifecycle Suite', () => {
  const timestamp = Date.now();

  const ownerCredentials = {
    name: `Lead Owner ${timestamp}`,
    email: `owner.lead.${timestamp}@test.realitysnap.com`,
    password: 'OwnerPassword123!',
    phone: '+919876530001',
    role: 'owner' as const,
  };

  const agentCredentials = {
    name: `Agent Prime ${timestamp}`,
    email: `agent.prime.${timestamp}@test.realitysnap.com`,
    password: 'AgentPassword123!',
    phone: '+919876530002',
    role: 'agent' as const,
  };

  const buyerCredentials = {
    name: `Inquiring Buyer ${timestamp}`,
    email: `buyer.inquiry.${timestamp}@test.realitysnap.com`,
    password: 'BuyerPassword123!',
    phone: '+919876530003',
    role: 'buyer' as const,
  };

  let ownerToken: string;
  let ownerId: string;

  let agentToken: string;
  let agentId: string;

  let buyerToken: string;
  let buyerId: string;

  let createdPropertyId: string;
  let createdLeadId: string;
  let marketplaceLeadId: string;
  let createdWebhookId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Owner
    const oRes = await request(app).post('/api/v1/auth/register').send(ownerCredentials);
    ownerToken = oRes.body.data.accessToken;
    ownerId = oRes.body.data.user._id;

    // 2. Register Agent
    const aRes = await request(app).post('/api/v1/auth/register').send(agentCredentials);
    agentToken = aRes.body.data.accessToken;
    agentId = aRes.body.data.user._id;

    // 3. Register Buyer
    const bRes = await request(app).post('/api/v1/auth/register').send(buyerCredentials);
    buyerToken = bRes.body.data.accessToken;
    buyerId = bRes.body.data.user._id;

    // 4. Create Property under Owner
    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: `Luxury Apartment In Jubilee Hills ${timestamp}`,
        description: 'Prime gated community apartment for CRM lead capture test.',
        price: 18000000,
        listingType: 'sale',
        propertyType: 'apartment',
        address: {
          locality: 'Jubilee Hills',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500033',
          country: 'India',
        },
        features: {
          bedrooms: 3,
          bathrooms: 3,
          areaSqFt: 2200,
        },
      });

    createdPropertyId = propRes.body.data._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.clearDatabase();
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // 1. PUBLIC LEAD CAPTURE & INGESTION
  // =========================================================================
  describe('1. Public Lead Capture & Ingestion', () => {
    it('should reject lead creation with invalid email format (400)', async () => {
      const res = await request(app)
        .post('/api/v1/leads')
        .send({
          property: createdPropertyId,
          name: 'Invalid Email Person',
          email: 'not-valid-email',
          phone: '+919876530009',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject lead creation without target or marketplace flag (400)', async () => {
      const res = await request(app)
        .post('/api/v1/leads')
        .send({
          name: 'Targetless Person',
          email: 'valid@example.com',
          phone: '+919876530009',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully submit public buyer inquiry for property (201)', async () => {
      const res = await request(app)
        .post('/api/v1/leads')
        .send({
          property: createdPropertyId,
          name: buyerCredentials.name,
          email: buyerCredentials.email,
          phone: buyerCredentials.phone,
          message: 'Interested in scheduling a private site visit this weekend.',
          city: 'Hyderabad',
          locality: 'Jubilee Hills',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('_id');

      createdLeadId = res.body.data._id;
      expect(res.body.data.status).toBe('new');
      expect(res.body.data.email).toBe(buyerCredentials.email);

      // Verify in MongoDB
      const dbLead = await Lead.findById(createdLeadId);
      expect(dbLead).not.toBeNull();
      expect(dbLead?.property?.toString()).toBe(createdPropertyId);
      expect(dbLead?.status).toBe('new');
    });

    it('should create a marketplace eligible lead (201)', async () => {
      const res = await request(app)
        .post('/api/v1/leads')
        .send({
          name: 'High Net Worth Investor',
          email: `hnw.${timestamp}@investor.com`,
          phone: '+919876539999',
          message: 'Looking for luxury penthouses in Kokapet or Gachibowli.',
          isMarketplaceEligible: true,
          city: 'Hyderabad',
          locality: 'Kokapet',
          price: 50000000,
        });

      expect(res.status).toBe(201);
      marketplaceLeadId = res.body.data._id;
    });
  });

  // =========================================================================
  // 2. LEAD ROUTING & INSPECTION
  // =========================================================================
  describe('2. Lead Routing & Inspection', () => {
    it('should list leads for property owner via /api/v1/leads (200)', async () => {
      const res = await request(app)
        .get('/api/v1/leads')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((l: any) => l._id === createdLeadId)).toBe(true);
    });

    it('should retrieve lead detail by ID (200)', async () => {
      const res = await request(app)
        .get(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdLeadId);
      expect(res.body.data.name).toBe(buyerCredentials.name);
    });
  });

  // =========================================================================
  // 3. PIPELINE STATUS PROGRESSION
  // =========================================================================
  describe('3. Pipeline Status Progression (New -> Contacted -> Qualified -> Closed)', () => {
    it('should transition lead status from new to contacted (200)', async () => {
      const res = await request(app)
        .patch(`/api/v1/leads/${createdLeadId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'contacted',
          notes: 'Spoke with buyer. Sent floor plan and pricing brochure.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('contacted');

      // Verify in MongoDB
      const dbLead = await Lead.findById(createdLeadId);
      expect(dbLead?.status).toBe('contacted');
    });

    it('should transition lead status to qualified (200)', async () => {
      const res = await request(app)
        .patch(`/api/v1/leads/${createdLeadId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'qualified',
          notes: 'Pre-approved home loan sanctioned by HDFC.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('qualified');
    });

    it('should transition lead status to closed (deal completed) (200)', async () => {
      const res = await request(app)
        .patch(`/api/v1/leads/${createdLeadId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'closed',
          notes: 'Sale agreement signed.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('closed');
    });
  });

  // =========================================================================
  // 4. CRM OUTBOUND WEBHOOK MANAGEMENT
  // =========================================================================
  describe('4. CRM Outbound Webhook Management', () => {
    it('should configure outbound CRM webhook (200 or 201)', async () => {
      const res = await request(app)
        .post('/api/v1/leads/webhooks')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          targetUrl: 'https://webhook.site/test-crm-sync',
          events: ['lead.created', 'lead.status_updated'],
          provider: 'custom',
          secretKey: 'SecretKeyForCrmSync123!',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('_id');

      createdWebhookId = res.body.data._id;

      // Verify in MongoDB
      const dbWebhook = await LeadWebhook.findById(createdWebhookId);
      expect(dbWebhook).not.toBeNull();
      expect(dbWebhook?.targetUrl).toBe('https://webhook.site/test-crm-sync');
    });

    it('should list configured webhooks for user (200)', async () => {
      const res = await request(app)
        .get('/api/v1/leads/webhooks')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((w: any) => w._id === createdWebhookId)).toBe(true);
    });

    it('should delete configured webhook (200)', async () => {
      const res = await request(app)
        .delete(`/api/v1/leads/webhooks/${createdWebhookId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbWebhook = await LeadWebhook.findById(createdWebhookId);
      expect(dbWebhook).toBeNull();
    });
  });

  // =========================================================================
  // 5. LEAD MARKETPLACE & AGENT PURCHASE
  // =========================================================================
  describe('5. Lead Marketplace & Agent Purchase', () => {
    it('should list marketplace eligible leads (200)', async () => {
      const res = await request(app)
        .get('/api/v1/leads/marketplace')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((l: any) => l._id === marketplaceLeadId)).toBe(true);
    });

    it('should reject purchase from unauthorized buyer role (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject purchase from agent without an active paid subscription (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/subscription/i);
    });

    it('should allow agent with active subscription to purchase marketplace lead (200)', async () => {
      // Grant active subscription to agent
      await Subscription.create({
        user: new Types.ObjectId(agentId),
        plan: 'gold',
        billingCycle: 'monthly',
        status: 'active',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      const res = await request(app)
        .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify in MongoDB: lead assigned to agent and marked purchased
      const dbLead = await Lead.findById(marketplaceLeadId);
      expect(dbLead?.isPurchased).toBe(true);
      expect(dbLead?.purchasedBy?.toString()).toBe(agentId.toString());

      // Verify audit transaction record generated in database
      const dbTx = await Transaction.findOne({ user: new Types.ObjectId(agentId), purpose: 'lead_purchase' });
      expect(dbTx).not.toBeNull();
    });

    it('should reject purchasing non-existent marketplace lead with active subscription (404)', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .post(`/api/v1/leads/marketplace/${nonExistentId}/purchase`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should reject purchasing a marketplace lead that has already been purchased (400)', async () => {
      const res = await request(app)
        .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already been purchased/i);
    });
  });

  // =========================================================================
  // 6. ADVERSARIAL & PERMISSION EDGE CASES
  // =========================================================================
  describe('6. Adversarial Security, IDOR & Boundary Edge Cases', () => {
    it('should reject lead creation referencing non-existent property (404)', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .post('/api/v1/leads')
        .send({
          property: nonExistentId,
          name: 'Anonymous Lead',
          email: 'anon@example.com',
          phone: '+919876530099',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should reject lead creation with malformed non-ObjectId property ID (400)', async () => {
      const res = await request(app)
        .post('/api/v1/leads')
        .send({
          property: 'invalid-mongo-id-lead-123',
          name: 'Anonymous Lead',
          email: 'anon@example.com',
          phone: '+919876530099',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthorized user from viewing a private lead via IDOR check (403)', async () => {
      // agentToken is neither owner, assigned, nor buyer of createdLeadId
      const res = await request(app)
        .get(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject single lead query with malformed non-ObjectId parameter (400)', async () => {
      const res = await request(app)
        .get('/api/v1/leads/invalid-mongo-id-xyz')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject status update with invalid status enum value (400)', async () => {
      const res = await request(app)
        .patch(`/api/v1/leads/${createdLeadId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          status: 'invalid_status_enum',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject status update from unauthorized third party (403)', async () => {
      const res = await request(app)
        .patch(`/api/v1/leads/${createdLeadId}/status`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          status: 'contacted',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject webhook configuration with invalid URL format (400)', async () => {
      const res = await request(app)
        .post('/api/v1/leads/webhooks')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          targetUrl: 'not-a-valid-http-url',
          events: ['lead.created'],
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 7. TEARDOWN & DELETION
  // =========================================================================
  describe('7. Teardown & Deletion', () => {
    it('should delete lead record (200)', async () => {
      const res = await request(app)
        .delete(`/api/v1/leads/${createdLeadId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbLead = await Lead.findById(createdLeadId);
      expect(dbLead).toBeNull();
    });
  });
});
