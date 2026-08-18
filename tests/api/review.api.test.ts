import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { Property } from '../../src/modules/property/property.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Vendor } from '../../src/modules/vendor/vendor.model';
import { Agent } from '../../src/modules/agent/agent.model';
import { User } from '../../src/modules/user/user.model';
import { Types } from 'mongoose';

describe('API: Review Endpoints Supertest with Real MongoDB Container', () => {
  let buyerToken: string;
  let buyerUserId: string;

  let propertyId: string;
  let builderId: string;
  let vendorId: string;
  let agentId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Reviewer (Buyer)
    const buyerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Reviewer Joe',
      email: 'joe.reviewer@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerRes.body.data.accessToken;
    buyerUserId = buyerRes.body.data.user._id || buyerRes.body.data.user.id;

    // 2. Create Target Builder
    const builder = await Builder.create({
      name: 'Skyline Developers',
      slug: 'skyline-developers',
      city: 'Hyderabad',
      description: 'Premium developers',
      totalProjects: 10,
      completedProjects: 8,
      ongoingProjects: 2,
      rating: 0,
      isVerified: true,
      owner: new Types.ObjectId(buyerUserId),
    });
    builderId = builder._id.toString();

    // 3. Create Target Property
    const prop = await Property.create({
      title: 'Skyline Heights 3BHK',
      slug: 'skyline-heights-3bhk',
      description: 'Luxury highrise 3BHK',
      price: 15000000,
      listingType: 'sale',
      propertyType: 'apartment',
      status: 'available',
      listingTier: 'featured',
      owner: new Types.ObjectId(buyerUserId),
      builder: builder._id,
      location: {
        type: 'Point',
        coordinates: [78.3489, 17.4401],
      },
      address: { locality: 'Gachibowli', city: 'Hyderabad', state: 'Telangana', country: 'India' },
      features: { bedrooms: 3, bathrooms: 3, areaSqFt: 1800 },
      amenities: ['Gym'],
      media: [{ url: 'https://example.com/prop.jpg', order: 1 }],
    });
    propertyId = prop._id.toString();

    // 4. Create Target Vendor
    const vendor = await Vendor.create({
      name: 'Elite Home Decors',
      slug: 'elite-home-decors',
      category: 'interior_design',
      description: 'Luxury modern interiors',
      phone: '+919988776655',
      email: 'info@elitedecors.com',
      city: 'Hyderabad',
      rating: 0,
      reviewCount: 0,
      isVerified: true,
    });
    vendorId = vendor._id.toString();

    // 5. Create Target Agent
    const agentUser = await User.create({
      name: 'Pro Agent Vikram',
      email: 'vikram.agent@example.com',
      password: 'Password123!',
      role: 'agent',
    });

    const agent = await Agent.create({
      user: agentUser._id,
      agencyName: 'Vikram Realty',
      city: 'Hyderabad',
      operatingLocalities: ['Gachibowli', 'Kondapur'],
      rating: 0,
      reviewCount: 0,
      isVerified: true,
    });
    agentId = agent._id.toString();
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/reviews', () => {
    it('should create a review for an agent', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'agent',
          targetId: agentId,
          rating: 5,
          comment: 'Vikram is an outstanding and trustworthy agent!',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.rating).toBe(5);
      expect(res.body.data.targetType).toBe('agent');
    });

    it('should create a review for a builder', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'builder',
          targetId: builderId,
          rating: 4,
          comment: 'Good construction quality and delivered on schedule.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.targetType).toBe('builder');
    });

    it('should create a review for a vendor', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'vendor',
          targetId: vendorId,
          rating: 5,
          comment: 'Exceptional interior design work!',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.targetType).toBe('vendor');
    });

    it('should create a review for a property', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'property',
          targetId: propertyId,
          rating: 5,
          comment: 'Beautiful layout and modern amenities.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.targetType).toBe('property');
    });

    it('should reject duplicate reviews from the same user with 409 Conflict', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'agent',
          targetId: agentId,
          rating: 4,
          comment: 'Second review attempt',
        });

      expect(res.status).toBe(409);
    });

    it('should return 404 when target entity does not exist', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'agent',
          targetId: nonExistentId,
          rating: 5,
        });

      expect(res.status).toBe(404);
    });

    it('should reject unauthenticated review submissions with 401', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .send({
          targetType: 'agent',
          targetId: agentId,
          rating: 5,
        });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/reviews', () => {
    it('should retrieve reviews for a target entity with populated user data', async () => {
      const res = await request(app)
        .get('/api/v1/reviews')
        .query({
          targetType: 'agent',
          targetId: agentId,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].user.name).toBe('Reviewer Joe');
      expect(res.body.data[0].rating).toBe(5);
      expect(res.body.meta).toBeDefined();
    });

    it('should return 400 when targetType or targetId query params are missing', async () => {
      const res = await request(app).get('/api/v1/reviews');
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/reviews/:id/reply', () => {
    it('should reject non-owner from replying to a review with 403', async () => {
      const getRes = await request(app)
        .get('/api/v1/reviews')
        .query({ targetType: 'agent', targetId: agentId });

      const reviewItem = getRes.body.data[0];

      const replyRes = await request(app)
        .post(`/api/v1/reviews/${reviewItem._id}/reply`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ message: 'Fake reply attempt' });

      expect(replyRes.status).toBe(403);
    });

    it('should allow agent entity owner to reply to a review', async () => {
      const loginRes = await request(app).post('/api/v1/auth/login').send({
        email: 'vikram.agent@example.com',
        password: 'Password123!',
      });
      const agentToken = loginRes.body.data.accessToken || loginRes.body.data.tokens?.accessToken;

      const getRes = await request(app)
        .get('/api/v1/reviews')
        .query({ targetType: 'agent', targetId: agentId });

      const reviewItem = getRes.body.data[0];

      const replyRes = await request(app)
        .post(`/api/v1/reviews/${reviewItem._id}/reply`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ message: 'Thank you for your valuable review!' });

      expect(replyRes.status).toBe(200);
      expect(replyRes.body.data.reply).toBeDefined();
      expect(replyRes.body.data.reply.message).toBe('Thank you for your valuable review!');
    });
  });

});

