import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Locality Hotspots & Heatmap Analytics Endpoints', () => {
  let token: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Analytics User',
      email: 'analyticsuser@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    token = regRes.body.data.accessToken;

    const { Subscription } = await import('../../src/modules/payment/subscription.model');
    await Subscription.create({
      user: regRes.body.data.user?._id || regRes.body.data.user?.id,
      plan: 'platinum',
      billingCycle: 'yearly',
      status: 'active',
      gateway: 'razorpay',
      startDate: new Date(),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    });

    // Seed multiple properties across localities
    const localities = [
      { locality: 'Gachibowli', city: 'Hyderabad', price: 15000000, lng: 78.3489, lat: 17.4401 },
      { locality: 'Gachibowli', city: 'Hyderabad', price: 18000000, lng: 78.3500, lat: 17.4410 },
      { locality: 'Kokapet', city: 'Hyderabad', price: 25000000, lng: 78.3305, lat: 17.4005 },
      { locality: 'Hitec City', city: 'Hyderabad', price: 12000000, lng: 78.3800, lat: 17.4500 },
    ];

    for (let i = 0; i < localities.length; i++) {
      const loc = localities[i];
      await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: `Hotspot Property ${i + 1} in ${loc.locality}`,
          description: `Prime property for testing locality hotspots and heatmap analytics in ${loc.locality}.`,
          price: loc.price,
          listingType: 'sale',
          propertyType: 'apartment',
          address: {
            locality: loc.locality,
            city: loc.city,
            state: 'Telangana',
            pincode: '500032',
          },
          location: {
            type: 'Point',
            coordinates: [loc.lng, loc.lat],
          },
          features: {
            areaSqFt: 2000,
          },
        });
    }
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('GET /api/v1/analytics/hotspots', () => {
    it('should retrieve locality clusters and GeoJSON heatmap features', async () => {
      const res = await request(app).get('/api/v1/analytics/hotspots?city=Hyderabad');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalLocalities).toBeGreaterThanOrEqual(3);
      expect(Array.isArray(res.body.data.hotspots)).toBe(true);

      const firstHotspot = res.body.data.hotspots[0];
      expect(firstHotspot.locality).toBeDefined();
      expect(firstHotspot.city).toBe('Hyderabad');
      expect(firstHotspot.totalListings).toBeGreaterThanOrEqual(1);
      expect(firstHotspot.demandIntensityScore).toBeDefined();
      expect(firstHotspot.centroid).toHaveLength(2);

      // Verify GeoJSON structure
      const geoJson = res.body.data.geoJson;
      expect(geoJson.type).toBe('FeatureCollection');
      expect(Array.isArray(geoJson.features)).toBe(true);
      expect(geoJson.features.length).toBe(res.body.data.totalLocalities);

      const firstFeature = geoJson.features[0];
      expect(firstFeature.type).toBe('Feature');
      expect(firstFeature.geometry.type).toBe('Point');
      expect(firstFeature.geometry.coordinates).toHaveLength(2);
      expect(firstFeature.properties.intensity).toBeGreaterThanOrEqual(0);
      expect(firstFeature.properties.intensity).toBeLessThanOrEqual(1);
    });
  });

  describe('GET /api/v1/properties/hotspots (Public Alias)', () => {
    it('should retrieve hotspots data via public properties route', async () => {
      const res = await request(app).get('/api/v1/properties/hotspots?city=Hyderabad');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalLocalities).toBeGreaterThanOrEqual(3);
      expect(res.body.data.geoJson.type).toBe('FeatureCollection');
    });
  });
});
