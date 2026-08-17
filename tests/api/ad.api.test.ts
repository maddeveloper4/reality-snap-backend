import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Advertisement Endpoints Supertest with Real MongoDB Container', () => {
  let advertiser1Token: string;
  let advertiser1Id: string;

  let advertiser2Token: string;

  let adminToken: string;

  let adId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Advertiser 1 (Agent)
    const ad1Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alpha Realty Agency',
      email: 'alpha.ad@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    advertiser1Token = ad1Res.body.data.accessToken;
    advertiser1Id = ad1Res.body.data.user._id || ad1Res.body.data.user.id;

    // 2. Register Advertiser 2 (Competitor Builder)
    const ad2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Beta Developer',
      email: 'beta.ad@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    advertiser2Token = ad2Res.body.data.accessToken;

    // 3. Register Admin User
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'System Ad Admin',
      email: 'adadmin@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'adadmin@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/ads - should reject unauthenticated or unvalidated ad creation', async () => {
    const unauthRes = await request(app).post('/api/v1/ads').send({
      title: 'No Auth Ad',
    });
    expect(unauthRes.status).toBe(401);

    const invalidRes = await request(app)
      .post('/api/v1/ads')
      .set('Authorization', `Bearer ${advertiser1Token}`)
      .send({
        title: 'Hi', // too short
        placement: 'invalid_placement',
      });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.success).toBe(false);
  });

  it('POST /api/v1/ads - should create a valid advertisement campaign', async () => {
    const now = new Date();
    const future = new Date(Date.now() + 86400000 * 30);

    const payload = {
      title: 'Luxury Villa Gachibowli Launch',
      placement: 'hero_banner',
      imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9',
      targetUrl: 'https://example.com/properties/luxury-villa',
      startDate: now.toISOString(),
      endDate: future.toISOString(),
      tier: 'premium',
    };

    const res = await request(app)
      .post('/api/v1/ads')
      .set('Authorization', `Bearer ${advertiser1Token}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Luxury Villa Gachibowli Launch');
    expect(res.body.data.advertiser).toBe(advertiser1Id);

    adId = res.body.data._id || res.body.data.id;
  });

  it('GET /api/v1/ads/active - should return active advertisements list', async () => {
    const res = await request(app).get('/api/v1/ads/active?placement=hero_banner');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.some((ad: any) => ad._id === adId)).toBe(true);
  });

  it('POST /api/v1/ads/:id/impression - should record an impression', async () => {
    const res = await request(app).post(`/api/v1/ads/${adId}/impression`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.impressions).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/v1/ads/impressions/batch - should record batch impressions', async () => {
    const res = await request(app)
      .post('/api/v1/ads/impressions/batch')
      .send({ adIds: [adId] });

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('impressions recorded');
  });

  it('POST /api/v1/ads/:id/click - should record click and return target URL', async () => {
    const res = await request(app).post(`/api/v1/ads/${adId}/click`);

    expect(res.status).toBe(200);
    expect(res.body.data.targetUrl).toBe('https://example.com/properties/luxury-villa');
  });

  it('PATCH /api/v1/ads/:id/status - should reject competitor modifying ad status (IDOR)', async () => {
    const res = await request(app)
      .patch(`/api/v1/ads/${adId}/status`)
      .set('Authorization', `Bearer ${advertiser2Token}`)
      .send({ status: 'paused' });

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('Unauthorized');
  });

  it('PATCH /api/v1/ads/:id/status - should allow owner to pause and resume ad', async () => {
    const pauseRes = await request(app)
      .patch(`/api/v1/ads/${adId}/status`)
      .set('Authorization', `Bearer ${advertiser1Token}`)
      .send({ status: 'paused' });

    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.status).toBe('paused');

    const resumeRes = await request(app)
      .patch(`/api/v1/ads/${adId}/status`)
      .set('Authorization', `Bearer ${advertiser1Token}`)
      .send({ status: 'active' });

    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.status).toBe('active');
  });

  it('GET /api/v1/ads/:id/analytics - should reject competitor from viewing analytics (IDOR)', async () => {
    const res = await request(app)
      .get(`/api/v1/ads/${adId}/analytics`)
      .set('Authorization', `Bearer ${advertiser2Token}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('Unauthorized');
  });

  it('GET /api/v1/ads/:id/analytics - should return CTR and performance metrics to owner', async () => {
    const res = await request(app)
      .get(`/api/v1/ads/${adId}/analytics`)
      .set('Authorization', `Bearer ${advertiser1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.impressions).toBeGreaterThanOrEqual(1);
    expect(res.body.data.clicks).toBeGreaterThanOrEqual(1);
    expect(typeof res.body.data.ctrPercentage).toBe('number');
    expect(res.body.data.isExpired).toBe(false);
  });

  it('GET /api/v1/ads/my-ads - should return advertiser campaigns with pagination', async () => {
    const res = await request(app)
      .get('/api/v1/ads/my-ads')
      .set('Authorization', `Bearer ${advertiser1Token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.meta).toBeDefined();
  });

  it('PATCH /api/v1/ads/:id/status - should allow admin to update any ad status', async () => {
    const res = await request(app)
      .patch(`/api/v1/ads/${adId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'active' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('active');
  });

  it('DELETE /api/v1/ads/:id - should reject competitor deleting ad (IDOR)', async () => {
    const res = await request(app)
      .delete(`/api/v1/ads/${adId}`)
      .set('Authorization', `Bearer ${advertiser2Token}`);

    expect(res.status).toBe(403);
  });

  it('DELETE /api/v1/ads/:id - should allow owner to delete their ad', async () => {
    const res = await request(app)
      .delete(`/api/v1/ads/${adId}`)
      .set('Authorization', `Bearer ${advertiser1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('deleted successfully');
  });
});
