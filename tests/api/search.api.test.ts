import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Agent } from '../../src/modules/agent/agent.model';
import { User } from '../../src/modules/user/user.model';
import { Types } from 'mongoose';

describe('API: Search, Autocomplete, Comparison & Saved Searches Endpoints', () => {
  let user1Token: string;
  let user1Id: string;

  let user2Token: string;
  let user2Id: string;

  let property1Id: string;
  let property2Id: string;
  let builderId: string;
  let projectId: string;
  let savedSearchId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register User 1
    const u1Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Search Tester One',
      email: 'search1@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    user1Token = u1Res.body.data.accessToken;
    user1Id = u1Res.body.data.user._id || u1Res.body.data.user.id;

    // 2. Register User 2
    const u2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Search Tester Two',
      email: 'search2@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    user2Token = u2Res.body.data.accessToken;
    user2Id = u2Res.body.data.user._id || u2Res.body.data.user.id;

    // 3. Create Seed Builder
    const builder = await Builder.create({
      name: 'Prestige Horizon Builders',
      slug: 'prestige-horizon-builders',
      city: 'Hyderabad',
      description: 'Award-winning developer in Hyderabad and Bangalore',
      totalProjects: 5,
      completedProjects: 3,
      ongoingProjects: 2,
      rating: 4.8,
      isVerified: true,
      owner: new Types.ObjectId(user1Id),
    });
    builderId = builder._id.toString();

    // 4. Create Seed Project
    const project = await Project.create({
      name: 'Prestige Oasis Luxury Living',
      slug: 'prestige-oasis-luxury-living',
      builder: builder._id,
      description: 'Luxury community project in Gachibowli with ultra-modern amenities',
      projectType: 'residential',
      status: 'under_construction',
      location: {
        type: 'Point',
        coordinates: [78.3489, 17.4401],
      },
      address: { locality: 'Gachibowli', city: 'Hyderabad', state: 'Telangana' },
      amenities: ['Clubhouse', 'Swimming Pool', 'Tennis Court'],
      unitConfigurations: [
        { name: '3 BHK', minAreaSqFt: 1800, maxAreaSqFt: 2200, minPrice: 15000000, maxPrice: 19000000 },
      ],
      media: [{ url: 'https://example.com/project.jpg', order: 1 }],
      isFeatured: true,
    });
    projectId = project._id.toString();

    // 5. Create Seed Properties
    const prop1 = await Property.create({
      title: 'Luxury 3BHK Apartment in Gachibowli',
      slug: 'luxury-3bhk-apartment-in-gachibowli',
      description: 'High floor corner apartment with panoramic skyline views',
      price: 13500000,
      listingType: 'sale',
      propertyType: 'apartment',
      status: 'available',
      listingTier: 'featured',
      owner: new Types.ObjectId(user1Id),
      builder: builder._id,
      project: project._id,
      location: {
        type: 'Point',
        coordinates: [78.3489, 17.4401],
      },
      address: { locality: 'Gachibowli', city: 'Hyderabad', state: 'Telangana', country: 'India' },
      features: { bedrooms: 3, bathrooms: 3, areaSqFt: 1850 },
      amenities: ['Gym', 'Pool'],
      media: [{ url: 'https://example.com/prop1.jpg', order: 1 }],
    });
    property1Id = prop1._id.toString();

    const prop2 = await Property.create({
      title: 'Premium 4BHK Villa in Jubilee Hills',
      slug: 'premium-4bhk-villa-in-jubilee-hills',
      description: 'Exclusive gated villa with private garden and clubhouse access',
      price: 35000000,
      listingType: 'sale',
      propertyType: 'villa',
      status: 'available',
      listingTier: 'premium',
      owner: new Types.ObjectId(user1Id),
      location: {
        type: 'Point',
        coordinates: [78.4125, 17.4319],
      },
      address: { locality: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana', country: 'India' },
      features: { bedrooms: 4, bathrooms: 4, areaSqFt: 3600 },
      amenities: ['Private Garden', 'Clubhouse'],
      media: [{ url: 'https://example.com/prop2.jpg', order: 1 }],
    });
    property2Id = prop2._id.toString();


    // 6. Create Seed Vendor
    await Vendor.create({
      name: 'DesignCraft Luxury Interiors',
      slug: 'designcraft-luxury-interiors',
      category: 'interior_design',
      description: 'Bespoke modern home design and architectural interior solutions',
      phone: '+919876543210',
      email: 'hello@designcraft.com',
      city: 'Hyderabad',
      rating: 4.9,
      reviewCount: 15,
      isVerified: true,
      portfolio: [{ title: 'Living Space', images: ['https://example.com/int1.jpg'] }],
    });

    // 7. Create Seed Agent
    const agentUser = await User.create({
      name: 'Senior Agent Rajesh',
      email: 'rajesh.agent@example.com',
      password: 'Password123!',
      role: 'agent',
    });

    await Agent.create({
      user: agentUser._id,
      agencyName: 'Prestige Realty Advisors',
      city: 'Hyderabad',
      operatingLocalities: ['Gachibowli', 'Hitec City', 'Jubilee Hills'],
      rating: 4.7,
      reviewCount: 8,
      isVerified: true,
    });
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('GET /api/v1/search (Global Search)', () => {
    it('should return multi-entity results when type is not specified', async () => {
      const res = await request(app)
        .get('/api/v1/search')
        .query({ q: 'Prestige' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('projects');
      expect(res.body.data).toHaveProperty('builders');
      expect(res.body.data).toHaveProperty('agents');
      expect(res.body.data.projects.length).toBeGreaterThan(0);
      expect(res.body.data.builders.length).toBeGreaterThan(0);
    });

    it('should return only properties when type=properties is provided', async () => {
      const res = await request(app)
        .get('/api/v1/search')
        .query({ q: 'Gachibowli', type: 'properties' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.properties).toBeDefined();
      expect(res.body.data.properties.length).toBeGreaterThan(0);
      expect(res.body.data.projects).toBeUndefined();
      expect(res.body.data.builders).toBeUndefined();
    });

    it('should return only projects when type=projects is provided', async () => {
      const res = await request(app)
        .get('/api/v1/search')
        .query({ q: 'Prestige', type: 'projects' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.projects).toBeDefined();
      expect(res.body.data.projects[0].name).toContain('Prestige Oasis');
      expect(res.body.data.projects[0].status).toBe('under_construction');
      expect(res.body.data.properties).toBeUndefined();
    });

    it('should return 400 when search query q is missing', async () => {
      const res = await request(app).get('/api/v1/search');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/search/autocomplete (Autocomplete)', () => {
    it('should return suggestions with type tags', async () => {
      const res = await request(app)
        .get('/api/v1/search/autocomplete')
        .query({ q: 'Gachi' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      const localitySuggestion = res.body.data.find((s: any) => s.type === 'locality' && s.value === 'Gachibowli');
      expect(localitySuggestion).toBeDefined();
    });

    it('should return 400 if query string is shorter than 2 characters', async () => {
      const res = await request(app)
        .get('/api/v1/search/autocomplete')
        .query({ q: 'a' });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/comparisons (Property Comparison)', () => {
    it('should successfully compare 2 valid properties', async () => {
      const res = await request(app)
        .post('/api/v1/comparisons')
        .send({
          propertyIds: [property1Id, property2Id],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
      expect(res.body.data[0]._id).toBe(property1Id);
      expect(res.body.data[1]._id).toBe(property2Id);
    });

    it('should return 400 if less than 2 property IDs are sent', async () => {
      const res = await request(app)
        .post('/api/v1/comparisons')
        .send({
          propertyIds: [property1Id],
        });

      expect(res.status).toBe(400);
    });
  });

  describe('Saved Searches CRUD & IDOR Defense (/api/v1/saved-searches)', () => {
    it('should create a saved search for authenticated user', async () => {
      const res = await request(app)
        .post('/api/v1/saved-searches')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: '3BHK in Gachibowli under 1.5Cr',
          filters: {
            city: 'Hyderabad',
            locality: 'Gachibowli',
            bedrooms: 3,
            maxPrice: 15000000,
          },
          notifyEmail: true,
          frequency: 'daily',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('3BHK in Gachibowli under 1.5Cr');
      expect(res.body.data.user).toBe(user1Id);
      savedSearchId = res.body.data._id;
    });

    it('should return saved searches of the logged-in user', async () => {
      const res = await request(app)
        .get('/api/v1/saved-searches')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0]._id).toBe(savedSearchId);
    });

    it('should update a saved search owned by the user', async () => {
      const res = await request(app)
        .patch(`/api/v1/saved-searches/${savedSearchId}`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: 'Updated 3BHK Search in Gachibowli',
          frequency: 'weekly',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('Updated 3BHK Search in Gachibowli');
      expect(res.body.data.frequency).toBe('weekly');
    });

    it('should prevent User 2 from updating User 1 saved search (IDOR Defense - 404)', async () => {
      const res = await request(app)
        .patch(`/api/v1/saved-searches/${savedSearchId}`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({
          title: 'Hacked Title',
        });

      expect(res.status).toBe(404);
    });

    it('should prevent User 2 from deleting User 1 saved search (IDOR Defense - 404)', async () => {
      const res = await request(app)
        .delete(`/api/v1/saved-searches/${savedSearchId}`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(404);
    });

    it('should allow User 1 to delete their own saved search', async () => {
      const res = await request(app)
        .delete(`/api/v1/saved-searches/${savedSearchId}`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify it is gone
      const verifyRes = await request(app)
        .get('/api/v1/saved-searches')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(verifyRes.body.data.length).toBe(0);
    });

    it('should reject unauthenticated access to saved searches with 401', async () => {
      const res = await request(app).get('/api/v1/saved-searches');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/search/frequent (Trending & Frequent Searches)', () => {
    it('should return trending localities, popular projects, builders, and categories', async () => {
      const res = await request(app).get('/api/v1/search/frequent');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(Array.isArray(res.body.data.trendingLocalities)).toBe(true);
      expect(Array.isArray(res.body.data.popularProjects)).toBe(true);
      expect(Array.isArray(res.body.data.topBuilders)).toBe(true);
      expect(Array.isArray(res.body.data.popularCategories)).toBe(true);
      expect(res.body.data.popularCategories.length).toBeGreaterThan(0);
    });
  });
});
