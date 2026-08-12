import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';

describe('API: AI Endpoints Supertest with Real MongoDB Container', () => {
  let samplePropertyId: string;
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
      title: 'AI Test Villa',
      slug: 'ai-test-villa-gachibowli',
      description: 'Spacious villa for testing AI endpoints',
      propertyType: 'villa',
      listingType: 'sale',
      status: 'available',
      price: 25000000,
      features: {
        bedrooms: 4,
        bathrooms: 4,
        areaSqFt: 3200,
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
    });
    samplePropertyId = property._id.toString();
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/ai/valuation - property valuation', async () => {
    const response = await request(app).post('/api/v1/ai/valuation').send({
      locality: 'Gachibowli',
      city: 'Hyderabad',
      areaSqFt: 1500,
      bedrooms: 3,
      propertyType: 'apartment',
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.estimatedPrice).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/market-trends - market trends for locality', async () => {
    const response = await request(app)
      .get('/api/v1/ai/market-trends')
      .query({ locality: 'Gachibowli', city: 'Hyderabad' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.averagePricePerSqFt).toBeGreaterThan(0);
  });

  it('POST /api/v1/ai/generate-description - property copy generator', async () => {
    const response = await request(app).post('/api/v1/ai/generate-description').send({
      title: 'Luxury 3BHK Apartment in HITEC City',
      propertyType: 'apartment',
      locality: 'HITEC City',
      city: 'Hyderabad',
      bedrooms: 3,
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.description).toBeDefined();
  });

  it('GET /api/v1/ai/investment-score/:propertyId - investment score', async () => {
    const response = await request(app).get(`/api/v1/ai/investment-score/${samplePropertyId}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.overall).toBeDefined();
  });

  it('GET /api/v1/ai/growth-prediction/:propertyId - growth prediction', async () => {
    const response = await request(app).get(`/api/v1/ai/growth-prediction/${samplePropertyId}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.oneYear).toBeDefined();
  });

  it('GET /api/v1/ai/legal-analysis/:propertyId - legal analysis', async () => {
    const response = await request(app).get(`/api/v1/ai/legal-analysis/${samplePropertyId}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.titleRisk).toBeDefined();
  });

  it('GET /api/v1/ai/investment-score/invalid_id - returns 400 for bad object id', async () => {
    const response = await request(app).get('/api/v1/ai/investment-score/invalid_id');

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('GET /api/v1/ai/emi-calculator - EMI calculation', async () => {
    const response = await request(app)
      .get('/api/v1/ai/emi-calculator')
      .query({ principal: 6000000, rateOfInterest: 8.5, tenureYears: 20 });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.monthlyEmi).toBeGreaterThan(0);
  });

  it('GET /api/v1/ai/affordability - loan affordability calculation', async () => {
    const response = await request(app)
      .get('/api/v1/ai/affordability')
      .query({ monthlyIncome: 150000, existingEmi: 10000, downPayment: 1500000 });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.maxPropertyPrice).toBeGreaterThan(0);
  });

  it('POST /api/v1/ai/chat - interactive AI real estate assistant', async () => {
    const response = await request(app).post('/api/v1/ai/chat').send({
      message: 'What should I verify before purchasing an apartment in Gachibowli?',
      propertyId: samplePropertyId,
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.reply).toBeDefined();
    expect(response.body.data.suggestions).toBeDefined();
  });

  it('POST /api/v1/ai/recommendations - smart AI property recommendations', async () => {
    const response = await request(app).post('/api/v1/ai/recommendations').send({
      city: 'Hyderabad',
      locality: 'Gachibowli',
      budget: 30000000,
      limit: 5,
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.recommendations).toBeDefined();
  });

  it('POST /api/v1/ai/staging - virtual staging image generation (authenticated)', async () => {
    const response = await request(app)
      .post(`/api/v1/ai/staging/${samplePropertyId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        roomDescription: 'Spacious master bedroom with hardwood flooring and natural sunlight',
        style: 'modern_luxury',
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.url).toBeDefined();
  });
});
