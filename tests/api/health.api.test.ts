import request from 'supertest';
import app from '../../src/app';

describe('API: GET /api/v1/health', () => {
  it('should return 200 status with health information', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('success', true);
    expect(response.body).toHaveProperty('message', 'Server is running');
    expect(response.body).toHaveProperty('database');
  });
});
