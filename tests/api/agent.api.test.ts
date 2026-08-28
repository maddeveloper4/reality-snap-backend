import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Agent Endpoints Supertest with Real MongoDB Container', () => {
  let agentToken: string;
  let adminToken: string;
  let buyerToken: string;
  let agentId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Register Agent
    const agentReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Agent John',
      email: 'agent.api.test@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agentToken = agentReg.body.data.accessToken;

    // Register Buyer
    const buyerReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Buyer Bob',
      email: 'buyer.api.test@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerReg.body.data.accessToken;

    // Register Admin
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Admin Boss',
      email: 'admin.agent.api@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin.agent.api@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/agents', () => {
    it('should forbid buyer from creating an agent profile', async () => {
      const res = await request(app)
        .post('/api/v1/agents')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          city: 'Hyderabad',
          agencyName: 'Illegal Agency',
        });

      expect(res.status).toBe(403);
    });

    it('should create an agent profile for authenticated agent user', async () => {
      const res = await request(app)
        .post('/api/v1/agents')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          licenseNumber: 'TS-AGENT-101',
          experienceYears: 5,
          agencyName: 'Cyber Realty',
          city: 'Hyderabad',
          operatingLocalities: ['HITEC City', 'Madhapur'],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.city).toBe('Hyderabad');
      expect(res.body.data.agencyName).toBe('Cyber Realty');
      agentId = res.body.data._id;
    });
  });

  describe('GET /api/v1/agents & GET /api/v1/agents/:id', () => {
    it('should list agents with pagination and city filter', async () => {
      const res = await request(app).get('/api/v1/agents?city=Hyderabad');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should get agent profile by ID', async () => {
      const res = await request(app).get(`/api/v1/agents/${agentId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(agentId);
    });
  });

  describe('PATCH /api/v1/agents/:id', () => {
    it('should update agent profile with agency info, logo, coverImage, serviceAreas, languages, socialLinks', async () => {
      const res = await request(app)
        .patch(`/api/v1/agents/${agentId}`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          experienceYears: 7,
          agencyName: 'Cyber Realty Premium',
          description: 'Top real estate advisory agency.',
          serviceAreas: ['HITEC City', 'Kondapur', 'Gachibowli'],
          languages: ['English', 'Telugu', 'Hindi'],
          socialLinks: {
            linkedin: 'https://linkedin.com/in/cyberrealty',
            facebook: 'https://facebook.com/cyberrealty',
          },
          logo: 'https://real-estate-marketplace-uploads.s3.ap-south-1.amazonaws.com/uploads/logo.jpeg',
          coverImage: 'https://real-estate-marketplace-uploads.s3.ap-south-1.amazonaws.com/uploads/cover.jpeg',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.experienceYears).toBe(7);
      expect(res.body.data.agencyName).toBe('Cyber Realty Premium');
      expect(res.body.data.description).toBe('Top real estate advisory agency.');
      expect(res.body.data.logo).toBe('https://real-estate-marketplace-uploads.s3.ap-south-1.amazonaws.com/uploads/logo.jpeg');
      expect(res.body.data.coverImage).toBe('https://real-estate-marketplace-uploads.s3.ap-south-1.amazonaws.com/uploads/cover.jpeg');
      expect(res.body.data.serviceAreas).toEqual(['HITEC City', 'Kondapur', 'Gachibowli']);
      expect(res.body.data.languages).toEqual(['English', 'Telugu', 'Hindi']);
      expect(res.body.data.socialLinks?.linkedin).toBe('https://linkedin.com/in/cyberrealty');
    });
  });

  describe('PATCH /api/v1/agents/:id/verify', () => {
    it('should allow admin to verify agent profile', async () => {
      const res = await request(app)
        .patch(`/api/v1/agents/${agentId}/verify`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isVerified: true });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isVerified).toBe(true);
    });

    it('should forbid non-admin from verifying agent profile', async () => {
      const res = await request(app)
        .patch(`/api/v1/agents/${agentId}/verify`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ isVerified: true });

      expect(res.status).toBe(403);
    });
  });
});
