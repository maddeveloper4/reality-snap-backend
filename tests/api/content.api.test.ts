import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Content & Location Supertest with Real MongoDB Container', () => {
  let adminToken: string;
  let buyerToken: string;
  let articleId: string;
  let articleSlug: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Content Editor',
      email: 'editor@example.com',
      password: 'Password123!',
      role: 'agent',
    });

    const userId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(userId, { role: 'admin' });

    // Login after promoting role to get updated token with admin role
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'editor@example.com',
      password: 'Password123!',
    });
    adminToken = loginRes.body.data.accessToken || loginRes.body.data.tokens?.accessToken;

    const buyerReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Regular Buyer',
      email: 'buyer.content@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerReg.body.data.accessToken || buyerReg.body.data.tokens?.accessToken;
  }, 120000);


  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/content - create article draft', async () => {
    const response = await request(app)
      .post('/api/v1/content')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Guide to Buying Luxury Villas in Hyderabad',
        summary: 'Essential factors to consider when investing in premium real estate.',
        content: 'Full article body covering RERA, clear title, gated community amenities, and resale value.',
        category: 'buying_guide',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.title).toContain('Buying Luxury Villas');
    articleId = response.body.data._id;
    articleSlug = response.body.data.slug;
  });

  it('POST /api/v1/content/:id/publish - publish article draft', async () => {
    const response = await request(app)
      .post(`/api/v1/content/${articleId}/publish`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('published');
  });

  it('PATCH /api/v1/content/:id - update article content', async () => {
    const response = await request(app)
      .patch(`/api/v1/content/${articleId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        summary: 'Updated essential factors to consider when investing in premium real estate.',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.summary).toContain('Updated');
  });

  it('GET /api/v1/content - list published magazine articles', async () => {
    const response = await request(app).get('/api/v1/content');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/content/:slug - fetch article by SEO slug', async () => {
    const response = await request(app).get(`/api/v1/content/${articleSlug}`);
    expect(response.status).toBe(200);
    expect(response.body.data.slug).toBe(articleSlug);
  });

  it('GET /api/v1/content/locations/suggest - location autocompletion', async () => {
    const response = await request(app).get('/api/v1/content/locations/suggest?q=Hyd');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('GET /api/v1/content/locations/popular - trending localities list', async () => {
    const response = await request(app).get('/api/v1/content/locations/popular?city=Hyderabad');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('DELETE /api/v1/content/:id - should reject non-admin deletion with 403', async () => {
    const response = await request(app)
      .delete(`/api/v1/content/${articleId}`)
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(response.status).toBe(403);
  });

  it('DELETE /api/v1/content/:id - admin can delete article', async () => {
    const response = await request(app)
      .delete(`/api/v1/content/${articleId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });
});
