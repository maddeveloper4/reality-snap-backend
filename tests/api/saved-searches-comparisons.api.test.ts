import request from 'supertest';
import app from '../../src/app';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Saved Searches & Property Comparisons Supertest with Real MongoDB Container', () => {
  let userToken: string;
  let propertyId1: string;
  let propertyId2: string;
  let savedSearchId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Searcher User',
      email: 'searcher@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    userToken = regRes.body.data.accessToken;
    const user = await User.findOne({ email: 'searcher@example.com' });

    // Create 2 properties for comparison tests
    const p1 = await Property.create({
      title: 'Comparison Property 1',
      slug: 'comp-prop-1',
      description: 'Property one description.',
      price: 10000000,
      listingType: 'sale',
      propertyType: 'apartment',
      address: { locality: 'Kondapur', city: 'Hyderabad', state: 'Telangana' },
      features: { areaSqFt: 1500 },
      media: [{ url: 'https://images.example.com/p1.jpg', order: 0 }],
      owner: user!._id,
    });
    propertyId1 = p1._id.toString();

    const p2 = await Property.create({
      title: 'Comparison Property 2',
      slug: 'comp-prop-2',
      description: 'Property two description.',
      price: 12000000,
      listingType: 'sale',
      propertyType: 'villa',
      address: { locality: 'Gachibowli', city: 'Hyderabad', state: 'Telangana' },
      features: { areaSqFt: 2200 },
      media: [{ url: 'https://images.example.com/p2.jpg', order: 0 }],
      owner: user!._id,
    });
    propertyId2 = p2._id.toString();
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/comparisons', () => {
    it('should compare properties side-by-side', async () => {
      const res = await request(app)
        .post('/api/v1/comparisons')
        .send({
          propertyIds: [propertyId1, propertyId2],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(2);
      expect(res.body.data[0]._id).toBe(propertyId1);
      expect(res.body.data[1]._id).toBe(propertyId2);
    });

    it('should return 400 if fewer than 2 properties provided for comparison', async () => {
      const res = await request(app)
        .post('/api/v1/comparisons')
        .send({
          propertyIds: [propertyId1],
        });

      expect(res.status).toBe(400);
    });
  });

  describe('Saved Searches Lifecycle (/api/v1/saved-searches)', () => {
    it('should create a saved search for authenticated user', async () => {
      const res = await request(app)
        .post('/api/v1/saved-searches')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: '3BHK in Gachibowli under 1.5Cr',
          filters: { city: 'Hyderabad', locality: 'Gachibowli', bedrooms: 3, maxPrice: 15000000 },
          notifyEmail: true,
          frequency: 'daily',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('3BHK in Gachibowli under 1.5Cr');
      savedSearchId = res.body.data._id;
    });

    it('should list saved searches for authenticated user', async () => {
      const res = await request(app)
        .get('/api/v1/saved-searches')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should update saved search criteria and alert settings', async () => {
      const res = await request(app)
        .patch(`/api/v1/saved-searches/${savedSearchId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: '3BHK in Gachibowli or Kondapur',
          frequency: 'instant',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('3BHK in Gachibowli or Kondapur');
      expect(res.body.data.frequency).toBe('instant');
    });

    it('should delete saved search', async () => {
      const res = await request(app)
        .delete(`/api/v1/saved-searches/${savedSearchId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
