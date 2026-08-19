import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Custom Drawn Map Polygon Spatial Search', () => {
  let token: string;

  // Polygon covering Kokapet / Financial District area:
  // [ [78.3200, 17.3900], [78.3600, 17.3900], [78.3600, 17.4300], [78.3200, 17.4300], [78.3200, 17.3900] ]
  const testPolygon = [
    [78.3200, 17.3900],
    [78.3600, 17.3900],
    [78.3600, 17.4300],
    [78.3200, 17.4300],
    [78.3200, 17.3900],
  ];

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Polygon Search Tester',
      email: 'polygontest@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    token = regRes.body.data.accessToken;

    // 1. Inside Kokapet (Point inside polygon)
    await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Kokapet Villa Inside Boundary',
        description: 'Prime luxury villa inside polygon bounds.',
        price: 35000000,
        listingType: 'sale',
        propertyType: 'villa',
        address: {
          locality: 'Kokapet',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500075',
        },
        location: {
          type: 'Point',
          coordinates: [78.3350, 17.4050],
        },
        features: { areaSqFt: 3500, bedrooms: 4 },
      });

    // 2. Another Inside Financial District (Point inside polygon)
    await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Financial District Penthouse Inside Boundary',
        description: 'Luxury high rise penthouse inside polygon bounds.',
        price: 28000000,
        listingType: 'sale',
        propertyType: 'apartment',
        address: {
          locality: 'Financial District',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500032',
        },
        location: {
          type: 'Point',
          coordinates: [78.3450, 17.4150],
        },
        features: { areaSqFt: 2800, bedrooms: 3 },
      });

    // 3. Outside in Secunderabad (Far outside polygon)
    await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Secunderabad Independent House Outside Boundary',
        description: 'Located far away in East Hyderabad.',
        price: 15000000,
        listingType: 'sale',
        propertyType: 'house',
        address: {
          locality: 'Secunderabad',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500003',
        },
        location: {
          type: 'Point',
          coordinates: [78.5000, 17.4400],
        },
        features: { areaSqFt: 2000, bedrooms: 3 },
      });
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/properties/search-polygon', () => {
    it('should filter and return only properties within the custom polygon boundary', async () => {
      const res = await request(app)
        .post('/api/v1/properties/search-polygon')
        .send({
          polygon: testPolygon,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.total).toBe(2);
      expect(res.body.data.properties).toHaveLength(2);

      const titles = res.body.data.properties.map((p: any) => p.title);
      expect(titles).toContain('Kokapet Villa Inside Boundary');
      expect(titles).toContain('Financial District Penthouse Inside Boundary');
      expect(titles).not.toContain('Secunderabad Independent House Outside Boundary');
    });

    it('should accept GeoJSON Polygon object format', async () => {
      const res = await request(app)
        .post('/api/v1/properties/search-polygon')
        .send({
          polygon: {
            type: 'Polygon',
            coordinates: [testPolygon],
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.total).toBe(2);
    });

    it('should support combining polygon search with price and bedrooms filters', async () => {
      const res = await request(app)
        .post('/api/v1/properties/search-polygon')
        .send({
          polygon: testPolygon,
          bedrooms: 4,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(1);
      expect(res.body.data.properties[0].title).toBe('Kokapet Villa Inside Boundary');
    });

    it('should reject request with invalid polygon coordinates', async () => {
      const res = await request(app)
        .post('/api/v1/properties/search-polygon')
        .send({
          polygon: [[78.33, 17.40]], // Only 1 point
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/properties/search-polygon', () => {
    it('should execute polygon search via query parameter', async () => {
      const res = await request(app).get(
        `/api/v1/properties/search-polygon?polygon=${encodeURIComponent(JSON.stringify(testPolygon))}`
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.total).toBe(2);
    });
  });
});
