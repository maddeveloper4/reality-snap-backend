import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Enhanced Reviews, Project Reviews & Helpful Upvoting', () => {
  let builderToken: string;
  let buyerToken: string;
  let builderId: string;
  let projectId: string;
  let reviewId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Builder
    const builderRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Prestige Builder Review',
      email: 'builderreview@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    builderToken = builderRes.body.data.accessToken;

    // Create Builder profile
    const bProfileRes = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Prestige Group Review Ltd',
        city: 'Hyderabad',
        reraNumber: 'RERA-HYD-REV-001',
      });
    builderId = bProfileRes.body.data._id;

    // Create Project
    const projRes = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Prestige High Fields Luxury',
        builder: builderId,
        description: 'A luxurious residential high-rise project with state of the art amenities and landscape gardens.',
        projectType: 'residential',
        status: 'under_construction',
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
    projectId = projRes.body.data._id;

    // 2. Register Buyer
    const buyerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Verified Buyer Tester',
      email: 'verifiedbuyer@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Project Reviews, Verified Buyer Tag & Helpful Upvotes', () => {
    it('should submit a review on project with verified buyer tag', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'project',
          targetId: projectId,
          rating: 5,
          comment: 'Outstanding construction progress and top-notch clubhouse amenities!',
          isVerifiedBuyer: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.targetType).toBe('project');
      expect(res.body.data.isVerifiedBuyer).toBe(true);
      expect(res.body.data.helpfulCount).toBe(0);
      reviewId = res.body.data._id;
    });

    it('should toggle helpful upvote on the review', async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/${reviewId}/helpful`)
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.helpfulCount).toBe(1);
      expect(res.body.data.hasVoted).toBe(true);
    });

    it('should allow project builder owner to post an official reply', async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/${reviewId}/reply`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          message: 'Thank you for your valuable feedback! We look forward to delivering on time.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reply.message).toContain('delivering on time');
    });

    it('should fetch project reviews including verified buyer tags and official replies', async () => {
      const res = await request(app).get(
        `/api/v1/reviews?targetType=project&targetId=${projectId}`
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].isVerifiedBuyer).toBe(true);
      expect(res.body.data[0].helpfulCount).toBe(1);
      expect(res.body.data[0].reply).toBeDefined();
    });
  });
});
