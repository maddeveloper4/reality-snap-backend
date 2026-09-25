import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';

describe('API: AI Endpoints Supertest with Real MongoDB Container', () => {
  let samplePropertyId: string;
  let sampleProjectId: string;
  let authToken: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'AI Test User',
      email: 'aitestuser@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    authToken = regRes.body.data.accessToken;
    const userId = regRes.body.data.user.id || regRes.body.data.user._id;

    const property = await Property.create({
      title: 'AI Test Villa in Gachibowli',
      slug: 'ai-test-villa-gachibowli',
      description: 'Spacious villa for testing AI endpoints',
      propertyType: 'villa',
      listingType: 'sale',
      status: 'available',
      price: 25000000,
      facing: 'East',
      features: {
        bedrooms: 4,
        bathrooms: 4,
        areaSqFt: 3200,
        facing: 'East',
      },
      address: {
        locality: 'Gachibowli',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500032',
        country: 'India',
      },
      owner: userId,
      isVerified: true,
      reraNumber: 'P02400009999',
    });
    samplePropertyId = property._id.toString();

    const builder = await Builder.create({
      name: 'Prestige Test Builder',
      slug: 'prestige-test-builder',
      city: 'Hyderabad',
      email: 'builder.ai@example.com',
      phone: '+919876543210',
      rating: 4.8,
      experienceYears: 20,
    });

    const project = await Project.create({
      name: 'Prestige AI Towers',
      slug: 'prestige-ai-towers',
      description: 'Ultra luxury project in financial district',
      projectType: 'residential',
      status: 'under_construction',
      builder: builder._id,
      address: {
        locality: 'Financial District',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500032',
      },
      reraNumber: 'P02400008888',
      priceRange: { min: 15000000, max: 40000000 },
    });
    sampleProjectId = project._id.toString();
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('GET /api/v1/ai/investment-score/:propertyId - investment score', async () => {
    const res = await request(app).get(`/api/v1/ai/investment-score/${samplePropertyId}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.overall).toBeDefined();
  });

  it('GET /api/v1/ai/growth-prediction/:propertyId - growth prediction', async () => {
    const res = await request(app).get(`/api/v1/ai/growth-prediction/${samplePropertyId}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.oneYear).toBeDefined();
  });

  it('GET /api/v1/ai/legal-analysis/:propertyId - legal analysis', async () => {
    const res = await request(app)
      .get(`/api/v1/ai/legal-analysis/${samplePropertyId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.titleRisk).toBeDefined();
  });

  it('GET /api/v1/ai/vastu-analysis/:propertyId - Vastu compliance analysis', async () => {
    const res = await request(app).get(`/api/v1/ai/vastu-analysis/${samplePropertyId}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.vastuScore).toBeGreaterThanOrEqual(80);
    expect(res.body.data.primaryFacing).toBe('East');
    expect(res.body.data.remedies.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/ai/vastu-analysis - standalone Vastu compliance evaluation', async () => {
    const res = await request(app)
      .post('/api/v1/ai/vastu-analysis')
      .send({
        primaryFacing: 'North-East',
        entranceDirection: 'North-East',
        kitchenDirection: 'South-East',
        masterBedroomDirection: 'South-West',
        poojaRoomDirection: 'North-East',
        locality: 'Gachibowli',
        city: 'Hyderabad',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.vastuScore).toBeGreaterThanOrEqual(85);
    expect(res.body.data.directionalScores.kitchen).toBeDefined();
  });

  it('GET /api/v1/ai/rental-forecast/:propertyId - rental yield & cashflow forecast', async () => {
    const res = await request(app).get(`/api/v1/ai/rental-forecast/${samplePropertyId}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.grossRentalYieldPercentage).toBeGreaterThan(0);
    expect(res.body.data.threeYearCashflowForecast.length).toBe(3);
  });

  it('POST /api/v1/ai/rental-forecast - standalone rental forecast calculation', async () => {
    const res = await request(app)
      .post('/api/v1/ai/rental-forecast')
      .send({
        price: 18000000,
        areaSqFt: 2200,
        locality: 'Gachibowli',
        city: 'Hyderabad',
        bedrooms: 3,
        furnishing: 'fully-furnished',
        propertyType: 'apartment',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.estimatedMonthlyRent).toBeGreaterThan(0);
    expect(res.body.data.grossRentalYieldPercentage).toBeGreaterThan(0);
    expect(res.body.data.threeYearCashflowForecast.length).toBe(3);
  });

  it('GET /api/v1/ai/neighborhood-score/:propertyId - property neighborhood score', async () => {
    const res = await request(app).get(`/api/v1/ai/neighborhood-score/${samplePropertyId}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.overallLifestyleScore).toBeGreaterThan(0);
    expect(res.body.data.safetyScore).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/neighborhood-score - query locality neighborhood score', async () => {
    const res = await request(app)
      .get('/api/v1/ai/neighborhood-score')
      .query({ locality: 'Gachibowli', city: 'Hyderabad' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.transitConnectivity).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/negotiation-insights/:propertyId - property-bound negotiation insights', async () => {
    const res = await request(app)
      .get(`/api/v1/ai/negotiation-insights/${samplePropertyId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.recommendedInitialOffer).toBeLessThan(25000000);
    expect(res.body.data.targetClosingPrice).toBeDefined();
    expect(res.body.data.negotiationTactics.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/ai/negotiation-insights - deal negotiation insights', async () => {
    const res = await request(app)
      .post('/api/v1/ai/negotiation-insights')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        listingPrice: 25000000,
        locality: 'Gachibowli',
        city: 'Hyderabad',
        daysOnMarket: 60,
        conditionRating: 4,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.recommendedInitialOffer).toBeLessThan(25000000);
    expect(res.body.data.potentialSavings).toBeGreaterThan(0);
    expect(res.body.data.negotiationTactics.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/ai/valuation - property valuation', async () => {
    const res = await request(app)
      .post('/api/v1/ai/valuation')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        locality: 'Gachibowli',
        city: 'Hyderabad',
        areaSqFt: 1500,
        bedrooms: 3,
        propertyType: 'apartment',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.estimatedPrice).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/market-trends - market trends for locality', async () => {
    const res = await request(app)
      .get('/api/v1/ai/market-trends')
      .set('Authorization', `Bearer ${authToken}`)
      .query({ locality: 'Gachibowli', city: 'Hyderabad' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.averagePricePerSqFt).toBeGreaterThan(0);
  });

  it('POST /api/v1/ai/generate-description - property copy generator', async () => {
    const res = await request(app)
      .post('/api/v1/ai/generate-description')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'Luxury 3BHK Apartment in HITEC City',
        propertyType: 'apartment',
        locality: 'HITEC City',
        city: 'Hyderabad',
        bedrooms: 3,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.description).toBeDefined();
  });

  it('POST /api/v1/ai/chat - interactive AI real estate assistant', async () => {
    const res = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        message: 'What should I verify before purchasing an apartment in Gachibowli?',
        propertyId: samplePropertyId,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).toBeDefined();
    expect(res.body.data.suggestions).toBeDefined();
  });

  it('POST /api/v1/ai/recommendations - smart AI property recommendations', async () => {
    const res = await request(app)
      .post('/api/v1/ai/recommendations')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        city: 'Hyderabad',
        locality: 'Gachibowli',
        budget: 30000000,
        limit: 5,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.recommendations).toBeDefined();
  });

  it('POST /api/v1/ai/staging/:propertyId - virtual staging image generation (authenticated)', async () => {
    const res = await request(app)
      .post(`/api/v1/ai/staging/${samplePropertyId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        roomDescription: 'Spacious master bedroom with hardwood flooring and natural sunlight',
        roomType: 'master_bedroom',
        style: 'contemporary_indian',
        furnishingLevel: 'fully_furnished',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.url).toBeDefined();
    expect(res.body.data.colorPalette).toBeDefined();
    expect(res.body.data.suggestedFurniture.length).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/project-report/:id - AI project report', async () => {
    const res = await request(app)
      .get(`/api/v1/ai/project-report/${sampleProjectId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.projectName).toBe('Prestige AI Towers');
    expect(res.body.data.overallScore).toBeGreaterThan(8);
  });

  it('GET /api/v1/ai/emi-calculator - EMI calculation', async () => {
    const res = await request(app)
      .get('/api/v1/ai/emi-calculator')
      .set('Authorization', `Bearer ${authToken}`)
      .query({ principal: 6000000, rateOfInterest: 8.5, tenureYears: 20 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.monthlyEmi).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/affordability - loan affordability calculation', async () => {
    const res = await request(app)
      .get('/api/v1/ai/affordability')
      .query({ monthlyIncome: 150000, existingEmi: 10000, downPayment: 1500000 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.maxPropertyPrice).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/investment-score/invalid_id - returns 400 for bad object id', async () => {
    const res = await request(app).get('/api/v1/ai/investment-score/invalid_id');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
