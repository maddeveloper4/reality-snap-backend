import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: AI Endpoints Supertest with Real MongoDB Container', () => {
  beforeAll(async () => {
    await TestMongoContainer.connect();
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
});
