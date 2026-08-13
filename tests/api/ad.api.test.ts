import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('Advertisement API Endpoints', () => {
  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('GET /api/v1/ads/active should return active advertisements list', async () => {
    const res = await request(app).get('/api/v1/ads/active');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
