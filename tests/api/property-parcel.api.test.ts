import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Property Parcel Boundary & Geospatial Area Endpoints', () => {
  let token: string;

  const validKokapetPolygon = {
    type: 'Polygon',
    coordinates: [
      [
        [78.3300, 17.4000],
        [78.33094, 17.4000],
        [78.33094, 17.4009],
        [78.3300, 17.4009],
        [78.3300, 17.4000],
      ],
    ],
  };

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Plot Seller',
      email: 'plotseller@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    token = regRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/properties with parcelPolygon', () => {
    it('should create property listing with parcelPolygon and automatically compute parcelAreaSqm and parcelAreaSqFt', async () => {
      const payload = {
        title: 'Commercial Land Plot in Kokapet Financial District',
        description: 'Prime commercial plot with clear title, RERA approved layout, and satellite parcel outline.',
        price: 85000000,
        listingType: 'sale',
        propertyType: 'commercial_plot',
        address: {
          locality: 'Kokapet',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500075',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [78.3305, 17.4005],
        },
        parcelPolygon: validKokapetPolygon,
        features: {
          areaSqFt: 108000,
        },
      };

      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.parcelPolygon).toBeDefined();
      expect(res.body.data.parcelPolygon.type).toBe('Polygon');
      expect(res.body.data.parcelAreaSqm).toBeGreaterThan(9000);
      expect(res.body.data.parcelAreaSqFt).toBeGreaterThan(100000);

      const propertyId = res.body.data._id;

      // Verify retrieval
      const getRes = await request(app).get(`/api/v1/properties/${propertyId}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.parcelPolygon.coordinates).toEqual(validKokapetPolygon.coordinates);
      expect(getRes.body.data.parcelAreaSqm).toBe(res.body.data.parcelAreaSqm);
      expect(getRes.body.data.parcelAreaSqFt).toBe(res.body.data.parcelAreaSqFt);
    });

    it('should reject property creation if parcelPolygon has unclosed linear ring', async () => {
      const invalidPolygon = {
        type: 'Polygon',
        coordinates: [
          [
            [78.3300, 17.4000],
            [78.33094, 17.4000],
            [78.33094, 17.4009],
            [78.3300, 17.4009], // Missing closing point
          ],
        ],
      };

      const payload = {
        title: 'Invalid Boundary Plot Listing',
        description: 'Testing unclosed boundary polygon validation.',
        price: 25000000,
        listingType: 'sale',
        propertyType: 'plot',
        address: {
          locality: 'Gachibowli',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        parcelPolygon: invalidPolygon,
        features: {
          areaSqFt: 5000,
        },
      };

      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('First and last coordinates of a GeoJSON polygon ring must be identical');
    });

    it('should update parcel polygon and recalculate parcelAreaSqm via PUT /api/v1/properties/:id', async () => {
      // First create standard listing
      const createRes = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Residential Plot to be Updated',
          description: 'Plot requiring aerial parcel boundary outline update.',
          price: 15000000,
          listingType: 'sale',
          propertyType: 'residential_plot',
          address: {
            locality: 'Narsingi',
            city: 'Hyderabad',
            state: 'Telangana',
          },
          features: {
            areaSqFt: 4500,
          },
        });

      expect(createRes.status).toBe(201);
      const propertyId = createRes.body.data._id;

      // Update with parcel polygon
      const updateRes = await request(app)
        .put(`/api/v1/properties/${propertyId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          parcelPolygon: validKokapetPolygon,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.parcelPolygon).toBeDefined();
      expect(updateRes.body.data.parcelAreaSqm).toBeGreaterThan(9000);
    });
  });
});
