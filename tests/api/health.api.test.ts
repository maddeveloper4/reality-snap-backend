import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: GET /api/v1/health', () => {
  beforeAll(async () => {
    await TestMongoContainer.connect();
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should return 200 status with health information when database is connected', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('success', true);
    expect(response.body).toHaveProperty('status', 'healthy');
    expect(response.body).toHaveProperty('message', 'Service is healthy');
    expect(response.body).toHaveProperty('database');
    expect(response.body.database.healthy).toBe(true);
  });
});
