import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Lead Inquiries Supertest with Real MongoDB Container', () => {
  let agent1Token: string;
  let agent1Id: string;
  let propertyId: string;

  let agent2Token: string;
  let agent2Id: string;

  let builderToken: string;
  let builderUserId: string;
  let projectId: string;

  let buyerToken: string;

  let adminToken: string;

  let propertyLeadId: string;
  let projectLeadId: string;
  let marketplaceLeadId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Agent 1
    const ag1Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Agent One Real Estate',
      email: 'agent1.leads@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agent1Token = ag1Res.body.data.accessToken;
    agent1Id = ag1Res.body.data.user._id || ag1Res.body.data.user.id;

    // Create a property for Agent 1
    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${agent1Token}`)
      .send({
        title: 'Commercial Office Space Hitec City',
        description: 'Prime location commercial property available for lease.',
        price: 85000,
        listingType: 'lease',
        propertyType: 'office',
        address: {
          locality: 'Hitec City',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        location: {
          type: 'Point',
          coordinates: [78.38, 17.44],
        },
        features: {
          areaSqFt: 2500,
        },
      });
    propertyId = propRes.body.data._id || propRes.body.data.id;

    // 2. Register Agent 2 (Initially unsubscribed)
    const ag2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Agent Two Properties',
      email: 'agent2.leads@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agent2Token = ag2Res.body.data.accessToken;
    agent2Id = ag2Res.body.data.user._id || ag2Res.body.data.user.id;

    // 3. Register Builder
    const bldRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Prestige Developers',
      email: 'prestige.leads@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    builderToken = bldRes.body.data.accessToken;
    builderUserId = bldRes.body.data.user._id || bldRes.body.data.user.id;

    // Create builder profile
    const bldProfRes = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Prestige Group',
        city: 'Hyderabad',
        description: 'Leading real estate builder',
      });
    const builderId = bldProfRes.body.data?._id || bldProfRes.body.data?.id;

    // Create a project for Builder
    const projRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Prestige High Fields',
        builder: builderId,
        description: 'Luxury high-rise residential apartments in Financial District.',
        projectType: 'residential',
        status: 'under_construction',
        location: {
          type: 'Point',
          coordinates: [78.38, 17.44],
        },
        address: {
          locality: 'Financial District',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        unitConfigurations: [
          { name: '3 BHK', minAreaSqFt: 1800, maxAreaSqFt: 2100, minPrice: 15000000, maxPrice: 18000000 },
        ],
      });
    projectId = projRes.body.data._id || projRes.body.data.id;

    // 4. Register Buyer
    const buyerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Retail Buyer',
      email: 'buyer.leads@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerRes.body.data.accessToken;

    // 5. Register Admin
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'System Admin',
      email: 'leadadmin@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'leadadmin@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/leads - should submit property lead inquiry and route to Agent 1', async () => {
    const res = await request(app).post('/api/v1/leads').send({
      property: propertyId,
      name: 'Interested Office Tenant',
      email: 'tenant@example.com',
      phone: '9988776655',
      message: 'Is this office space available for immediate possession?',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.assignedTo).toBe(agent1Id);
    expect(res.body.data.city).toBe('Hyderabad');
    propertyLeadId = res.body.data._id || res.body.data.id;
  });

  it('POST /api/v1/leads - should submit project lead inquiry and route to Builder owner', async () => {
    const res = await request(app).post('/api/v1/leads').send({
      project: projectId,
      name: 'Luxury Home Buyer',
      email: 'homebuyer@example.com',
      phone: '9988776644',
      message: 'Interested in the 3 BHK unit floor plan.',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.assignedTo).toBe(builderUserId);
    projectLeadId = res.body.data._id || res.body.data.id;
  });

  it('POST /api/v1/leads - should submit unassigned marketplace eligible lead', async () => {
    const res = await request(app).post('/api/v1/leads').send({
      isMarketplaceEligible: true,
      name: 'General Buyer',
      email: 'generalbuyer@example.com',
      phone: '9123456780',
      city: 'Hyderabad',
      locality: 'Kondapur',
      price: 499,
      message: 'Looking for 2 BHK flats in Kondapur under 90L.',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.isMarketplaceEligible).toBe(true);
    expect(res.body.data.isPurchased).toBe(false);
    marketplaceLeadId = res.body.data._id || res.body.data.id;
  });

  it('GET /api/v1/leads/marketplace - should return marketplace leads with masked phone and email', async () => {
    const res = await request(app)
      .get('/api/v1/leads/marketplace?city=Hyderabad')
      .set('Authorization', `Bearer ${agent1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);

    const mLead = res.body.data.find((l: any) => l._id === marketplaceLeadId);
    expect(mLead).toBeDefined();
    expect(mLead.phone).toContain('******');
    expect(mLead.email).toContain('***');
  });

  it('POST /api/v1/leads/marketplace/:id/purchase - should reject buyer role', async () => {
    const res = await request(app)
      .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(res.status).toBe(403);
  });

  it('POST /api/v1/leads/marketplace/:id/purchase - should reject agent without active subscription', async () => {
    const res = await request(app)
      .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
      .set('Authorization', `Bearer ${agent2Token}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('active paid subscription');
  });

  it('POST /api/v1/leads/marketplace/:id/purchase - should unlock lead for agent with active subscription', async () => {
    // Grant Agent 2 an active Gold subscription
    await Subscription.create({
      user: agent2Id,
      plan: 'gold',
      billingCycle: 'monthly',
      status: 'active',
      razorpayOrderId: 'order_test_123',
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000 * 30),
    });

    const res = await request(app)
      .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
      .set('Authorization', `Bearer ${agent2Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isPurchased).toBe(true);
    expect(res.body.data.purchasedBy).toBe(agent2Id);
    expect(res.body.data.assignedTo).toBe(agent2Id);
    expect(res.body.data.phone).toBe('9123456780'); // Unmasked
  });

  it('POST /api/v1/leads/marketplace/:id/purchase - should reject purchasing already purchased lead', async () => {
    // Grant Agent 1 an active subscription as well
    await Subscription.create({
      user: agent1Id,
      plan: 'platinum',
      billingCycle: 'monthly',
      status: 'active',
      razorpayOrderId: 'order_test_456',
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000 * 30),
    });

    const res = await request(app)
      .post(`/api/v1/leads/marketplace/${marketplaceLeadId}/purchase`)
      .set('Authorization', `Bearer ${agent1Token}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('already been purchased');
  });


  it('GET /api/v1/leads/:id - should reject competitor from viewing lead details (IDOR)', async () => {
    const res = await request(app)
      .get(`/api/v1/leads/${marketplaceLeadId}`)
      .set('Authorization', `Bearer ${agent1Token}`);

    expect(res.status).toBe(403);
  });

  it('GET /api/v1/leads/:id - should return full lead details to assigned owner', async () => {
    const res = await request(app)
      .get(`/api/v1/leads/${marketplaceLeadId}`)
      .set('Authorization', `Bearer ${agent2Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(marketplaceLeadId);
    expect(res.body.data.phone).toBe('9123456780');
  });

  it('PATCH /api/v1/leads/:id/status - should reject competitor updating status (IDOR)', async () => {
    const res = await request(app)
      .patch(`/api/v1/leads/${propertyLeadId}/status`)
      .set('Authorization', `Bearer ${agent2Token}`)
      .send({ status: 'contacted' });

    expect(res.status).toBe(403);
  });

  it('PATCH /api/v1/leads/:id/status - should allow assigned owner to update status and add notes', async () => {
    const res = await request(app)
      .patch(`/api/v1/leads/${propertyLeadId}/status`)
      .set('Authorization', `Bearer ${agent1Token}`)
      .send({
        status: 'contacted',
        notes: 'Called tenant, site visit scheduled for Saturday.',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('contacted');
    expect(res.body.data.notes).toContain('site visit scheduled');
  });

  it('DELETE /api/v1/leads/:id - should reject competitor deleting lead (IDOR)', async () => {
    const res = await request(app)
      .delete(`/api/v1/leads/${propertyLeadId}`)
      .set('Authorization', `Bearer ${agent2Token}`);

    expect(res.status).toBe(403);
  });

  it('DELETE /api/v1/leads/:id - should allow assigned owner to delete lead', async () => {
    const res = await request(app)
      .delete(`/api/v1/leads/${propertyLeadId}`)
      .set('Authorization', `Bearer ${agent1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('deleted successfully');
  });
});
