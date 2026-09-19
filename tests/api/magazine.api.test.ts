import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Magazine & Featured Properties Endpoints', () => {
  let adminToken: string;
  let ownerToken: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();
    await TestMongoContainer.clearDatabase();

    // 1. Register and promote admin
    await request(app).post('/api/v1/auth/register').send({
      name: 'Admin Magazine Tester',
      email: 'adminmagazine@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    await User.updateOne({ email: 'adminmagazine@example.com' }, { role: 'admin' });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'adminmagazine@example.com',
      password: 'Password123!',
    });
    adminToken = loginRes.body.data.accessToken;

    // 2. Register owner and create property
    const ownerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Property Owner Tester',
      email: 'propertyowner@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    ownerToken = ownerRes.body.data.accessToken;

    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Luxury 3BHK Apartment in Financial District',
        description: 'Spectacular panoramic high-rise view with luxury finishes throughout.',
        price: 15000000,
        propertyType: 'apartment',
        listingType: 'sale',
        features: {
          bedrooms: 3,
          bathrooms: 3,
          areaSqFt: 2200,
        },
        address: {
          locality: 'Financial District',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500032',
        },
        location: {
          type: 'Point',
          coordinates: [78.3489, 17.4401],
        },
      });

    expect(propRes.status).toBe(201);

    // 3. Create magazine articles
    await request(app)
      .post('/api/v1/content')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Featured Market Trends and Projections 2026',
        content: 'Deep-dive analysis into Tier-1 tech city housing yields and infrastructure growth.',
        summary: 'Market trends overview and top investment corridors.',
        category: 'market_trends',
        isFeatured: true,
        status: 'published',
      });

    await request(app)
      .post('/api/v1/content')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'First-Time Home Buyer Complete Playbook',
        content: 'Step-by-step checklist from loan pre-approval to registry conveyance.',
        summary: 'Essential buying guide for new home purchasers.',
        category: 'buying_guide',
        isFeatured: false,
        status: 'published',
      });
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Magazine Routes (/magazine)', () => {
    it('GET /api/v1/magazine should return list of published articles', async () => {
      const res = await request(app).get('/api/v1/magazine');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('GET /api/v1/magazine/featured should return featured articles', async () => {
      const res = await request(app).get('/api/v1/magazine/featured');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].isFeatured).toBe(true);
    });

    it('GET /api/v1/magazine/trending should return trending articles', async () => {
      const res = await request(app).get('/api/v1/magazine/trending');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/v1/magazine/categories should return magazine categories with counts', async () => {
      const res = await request(app).get('/api/v1/magazine/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      const marketTrends = res.body.data.find((c: any) => c.key === 'market_trends');
      expect(marketTrends).toBeDefined();
      expect(marketTrends.articleCount).toBeGreaterThanOrEqual(1);
    });

    it('POST /api/v1/content - create article draft with custom slug, tags, and aliases', async () => {
      const res = await request(app)
        .post('/api/v1/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Upcoming Metro Line Extensions in Hyderabad',
          slug: 'upcoming-metro-line-extensions-hyderabad',
          content: 'Detailed expansion plan of Phase 2 Hyderabad metro rail connecting Airport to Financial District.',
          summary: 'Hyderabad Metro Phase 2 infrastructure coverage.',
          category: 'area_insights',
          featured: true,
          tags: ['metro', 'infrastructure', 'connectivity'],
          locationTags: ['Airport', 'Gachibowli'],
          status: 'draft',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.slug).toBe('upcoming-metro-line-extensions-hyderabad');
      expect(res.body.data.status).toBe('draft');
      expect(res.body.data.featured).toBe(true);
      expect(res.body.data.isFeatured).toBe(true);
      expect(res.body.data.excerpt).toBe('Hyderabad Metro Phase 2 infrastructure coverage.');
      expect(res.body.data.desc).toBe('Hyderabad Metro Phase 2 infrastructure coverage.');
      expect(res.body.data.tags).toContain('metro');
      expect(res.body.data.locationTags).toContain('Airport');
    });

    it('GET /api/v1/magazine - draft should not appear in default public feed', async () => {
      const res = await request(app).get('/api/v1/magazine');
      expect(res.status).toBe(200);
      const slugs = res.body.data.map((a: any) => a.slug);
      expect(slugs).not.toContain('upcoming-metro-line-extensions-hyderabad');
    });

    it('GET /api/v1/magazine?status=draft - should return drafts for CMS', async () => {
      const res = await request(app).get('/api/v1/magazine?status=draft');
      expect(res.status).toBe(200);
      const slugs = res.body.data.map((a: any) => a.slug);
      expect(slugs).toContain('upcoming-metro-line-extensions-hyderabad');
    });

    it('GET /api/v1/magazine?status=all&sort=-createdAt - should return both drafts and published sorted', async () => {
      const res = await request(app).get('/api/v1/magazine?status=all&sort=-createdAt');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(3);
      // Newest created draft should be at the top
      expect(res.body.data[0].slug).toBe('upcoming-metro-line-extensions-hyderabad');
    });
  });

  describe('Featured Properties (/properties/featured)', () => {
    it('GET /api/v1/properties/featured should return listings with graceful fallback', async () => {
      const res = await request(app).get('/api/v1/properties/featured');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].title).toBeDefined();
      expect(typeof res.body.data[0].title).toBe('string');
    });
  });
});
