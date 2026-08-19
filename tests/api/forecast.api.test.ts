import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Predictive Locality Appreciation Forecast Endpoints', () => {
  let agentToken: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Register Agent
    const agentRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Forecast Agent Test',
      email: 'forecastagent@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agentToken = agentRes.body.data.accessToken;

    // Create Property in Gachibowli
    await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        title: 'Premium 3BHK Forecast Apartment',
        description: 'Modern luxury home with high investment growth potential.',
        price: 15000000,
        propertyType: 'apartment',
        listingType: 'sale',
        address: {
          locality: 'Gachibowli',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500032',
        },
        location: {
          type: 'Point',
          coordinates: [78.3489, 17.4401],
        },
        features: {
          bedrooms: 3,
          bathrooms: 3,
          areaSqFt: 2500,
        },
      });
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('GET /api/v1/analytics/forecast/:locality', () => {
    it('should return multi-year appreciation forecasts for existing locality', async () => {
      const res = await request(app).get('/api/v1/analytics/forecast/Gachibowli');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.locality).toBe('Gachibowli');
      expect(res.body.data.currentMarket.totalListings).toBeGreaterThanOrEqual(1);
      expect(res.body.data.currentMarket.avgPricePerSqFt).toBe(6000);
      expect(res.body.data.projections).toHaveLength(3);
      expect(res.body.data.metrics.annualCagrPercent).toBeGreaterThan(0);
      expect(res.body.data.metrics.investmentRating).toBeDefined();
    });

    it('should support city query filter', async () => {
      const res = await request(app).get('/api/v1/analytics/forecast/Gachibowli?city=Hyderabad');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.city).toBe('Hyderabad');
      expect(res.body.data.projections).toHaveLength(3);
    });
  });
});
