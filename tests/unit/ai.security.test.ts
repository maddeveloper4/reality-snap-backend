import express from 'express';
import request from 'supertest';
import { aiRoutes } from '../../src/modules/ai/ai.routes';
import { aiRateLimiter } from '../../src/middlewares/rate-limit.middleware';
import { errorHandler } from '../../src/middlewares/error.middleware';

// Create a lightweight Express test app with aiRoutes mounted
const app = express();
app.use(express.json());
app.use('/api/v1/ai', aiRoutes);
app.use(errorHandler);

describe('Unit: AI Endpoints Security & Rate Limiting (CRIT-06)', () => {
  describe('Unauthenticated Generative AI Route Protection (401)', () => {
    it('should reject unauthenticated request to POST /api/v1/ai/chat with 401', async () => {
      const res = await request(app)
        .post('/api/v1/ai/chat')
        .send({ message: 'Hello AI' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthenticated request to POST /api/v1/ai/generate-description with 401', async () => {
      const res = await request(app)
        .post('/api/v1/ai/generate-description')
        .send({
          title: 'Modern Apartment',
          propertyType: 'apartment',
          city: 'Hyderabad',
          bedrooms: 3,
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthenticated request to POST /api/v1/ai/valuation with 401', async () => {
      const res = await request(app)
        .post('/api/v1/ai/valuation')
        .send({
          locality: 'Banjara Hills',
          city: 'Hyderabad',
          size: 2000,
          propertyType: 'apartment',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthenticated request to POST /api/v1/ai/negotiation-insights with 401', async () => {
      const res = await request(app)
        .post('/api/v1/ai/negotiation-insights')
        .send({
          propertyPrice: 15000000,
          marketPrice: 14000000,
          daysOnMarket: 45,
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthenticated request to GET /api/v1/ai/legal-analysis/:propertyId with 401', async () => {
      const res = await request(app).get('/api/v1/ai/legal-analysis/507f1f77bcf86cd799439011');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthenticated request to GET /api/v1/ai/project-report/:id with 401', async () => {
      const res = await request(app).get('/api/v1/ai/project-report/507f1f77bcf86cd799439011');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Public Calculation Utilities (Unauthenticated Access Permitted)', () => {
    it('should allow public access to GET /api/v1/ai/emi-calculator without auth', async () => {
      const res = await request(app).get(
        '/api/v1/ai/emi-calculator?principal=5000000&rateOfInterest=8.5&tenureYears=20'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('monthlyEmi');
    });

    it('should allow public access to GET /api/v1/ai/affordability without auth', async () => {
      const res = await request(app).get(
        '/api/v1/ai/affordability?monthlyIncome=150000&existingEmi=20000&rateOfInterest=8.5&tenureYears=20'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('maxEligibleLoan');
    });
  });

  describe('AI Rate Limiter Middleware Configuration', () => {
    it('should be exported as an Express request handler', () => {
      expect(typeof aiRateLimiter).toBe('function');
    });
  });
});
