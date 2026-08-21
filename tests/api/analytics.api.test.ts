import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';

describe('API: Analytics Endpoints Supertest with Real MongoDB Container', () => {
  let userToken: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Analytics User',
      email: 'analytics.api@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    userToken = regRes.body.data.accessToken;

    const owner = await User.findOne({ email: 'analytics.api@example.com' });

    // Seed a couple of properties for analytics computation
    await Property.create([
      {
        title: 'Analytics Test Flat 1',
        slug: 'analytics-test-flat-1',
        description: 'Quality flat in Gachibowli.',
        price: 12000000,
        listingType: 'sale',
        propertyType: 'apartment',
        address: { locality: 'Gachibowli', city: 'Hyderabad', state: 'Telangana' },
        location: { type: 'Point', coordinates: [78.35, 17.44] },
        features: { areaSqFt: 1800 },
        media: [{ url: 'https://images.example.com/f1.jpg', order: 0 }],
        views: 120,
        owner: owner?._id,
      },
      {
        title: 'Analytics Test Flat 2',
        slug: 'analytics-test-flat-2',
        description: 'Quality flat in Madhapur.',
        price: 15000000,
        listingType: 'sale',
        propertyType: 'apartment',
        address: { locality: 'Madhapur', city: 'Hyderabad', state: 'Telangana' },
        location: { type: 'Point', coordinates: [78.38, 17.45] },
        features: { areaSqFt: 2200 },
        media: [{ url: 'https://images.example.com/f2.jpg', order: 0 }],
        views: 350,
        owner: owner?._id,
      },
    ]);
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('GET /api/v1/analytics/hotspots', () => {
    it('should return locality hotspots and GeoJSON heatmap features', async () => {
      const response = await request(app).get('/api/v1/analytics/hotspots?city=Hyderabad');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.hotspots).toBeDefined();
      expect(Array.isArray(response.body.data.hotspots)).toBe(true);
      expect(response.body.data.geoJson).toBeDefined();
      expect(response.body.data.geoJson.type).toBe('FeatureCollection');
    });
  });

  describe('GET /api/v1/analytics/forecast/:locality', () => {
    it('should return predictive price projections and market CAGR for locality', async () => {
      const response = await request(app).get('/api/v1/analytics/forecast/Gachibowli?city=Hyderabad');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.locality).toBe('Gachibowli');
      expect(response.body.data.metrics).toBeDefined();
      expect(response.body.data.metrics.annualCagrPercent).toBeGreaterThan(0);
      expect(Array.isArray(response.body.data.projections)).toBe(true);
      expect(response.body.data.projections.length).toBe(3);
    });
  });

  describe('GET /api/v1/analytics/dashboard', () => {
    it('should require authentication and return dashboard analytics', async () => {
      const unauthRes = await request(app).get('/api/v1/analytics/dashboard');
      expect(unauthRes.status).toBe(401);

      const authRes = await request(app)
        .get('/api/v1/analytics/dashboard')
        .set('Authorization', `Bearer ${userToken}`);

      expect(authRes.status).toBe(200);
      expect(authRes.body.success).toBe(true);
      expect(authRes.body.data).toBeDefined();
    });
  });
});
