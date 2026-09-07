import request from 'supertest';
import { Types } from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../../src/app';
import { config } from '../../src/config';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Conversation, Message } from '../../src/modules/chat/chat.model';
import { Review } from '../../src/modules/review/review.model';
import { Question } from '../../src/modules/qa/qa.model';
import { SupportTicket } from '../../src/modules/support/support.model';

function createTestToken(user: any): string {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    },
    config.jwt.secret,
    { expiresIn: '1d' }
  );
}

describe('Engagement, Public Q&A & Support SLA Lifecycle End-to-End Suite', () => {
  let buyerUser: any;
  let buyerToken: string;

  let sellerUser: any;
  let sellerToken: string;

  let bystanderUser: any;
  let bystanderToken: string;

  let adminUser: any;
  let adminToken: string;

  let testProperty: any;
  let testBuilder: any;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Create clean test users with required password field
    buyerUser = await User.create({
      name: 'Engagement Buyer',
      email: `engagement_buyer_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'buyer',
      isEmailVerified: true,
    });
    buyerToken = createTestToken(buyerUser);

    sellerUser = await User.create({
      name: 'Engagement Seller',
      email: `engagement_seller_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'agent',
      isEmailVerified: true,
    });
    sellerToken = createTestToken(sellerUser);

    bystanderUser = await User.create({
      name: 'Engagement Bystander',
      email: `engagement_bystander_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'buyer',
      isEmailVerified: true,
    });
    bystanderToken = createTestToken(bystanderUser);

    adminUser = await User.create({
      name: 'Engagement Admin',
      email: `engagement_admin_${Date.now()}@example.com`,
      password: 'Password123!',
      role: 'admin',
      isEmailVerified: true,
    });
    adminToken = createTestToken(adminUser);

    // 2. Create test property owned by seller
    testProperty = await Property.create({
      title: 'Engagement Waterfront Condo',
      slug: `engagement-waterfront-condo-${Date.now()}`,
      description: 'Luxury condominium with oceanfront view for testing chat & reviews',
      propertyType: 'apartment',
      listingType: 'sale',
      price: 15000000,
      features: {
        bedrooms: 3,
        bathrooms: 3,
        areaSqFt: 2200,
      },
      address: {
        line1: 'Ocean Drive 42',
        locality: 'Marine Drive',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        country: 'India',
      },
      location: {
        type: 'Point',
        coordinates: [72.8258, 18.975],
      },
      status: 'available',
      owner: sellerUser._id,
    });

    // 3. Create test builder owned by seller with required city
    testBuilder = await Builder.create({
      name: 'Engagement Prestige Builders',
      slug: `engagement-prestige-builders-${Date.now()}`,
      description: 'Top grade real estate developers with high quality residential offerings',
      owner: sellerUser._id,
      city: 'Mumbai',
      establishedYear: 2005,
    });
  }, 60000);

  afterAll(async () => {
    await Conversation.deleteMany({ participants: { $in: [buyerUser?._id, sellerUser?._id, bystanderUser?._id] } });
    await Message.deleteMany({ sender: { $in: [buyerUser?._id, sellerUser?._id, bystanderUser?._id] } });
    if (testProperty) await Review.deleteMany({ targetId: testProperty._id });
    if (testBuilder) await Question.deleteMany({ targetId: testBuilder._id });
    await SupportTicket.deleteMany({ email: { $regex: /engagement_/ } });
    if (testProperty) await Property.findByIdAndDelete(testProperty._id);
    if (testBuilder) await Builder.findByIdAndDelete(testBuilder._id);
    await User.deleteMany({ _id: { $in: [buyerUser?._id, sellerUser?._id, bystanderUser?._id, adminUser?._id] } });
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // DOMAIN 1: DIRECT MESSAGING & CHAT LIFECYCLE
  // =========================================================================
  describe('Direct Messaging & Conversation Flow', () => {
    let conversationId: string;

    it('should start a conversation between buyer and seller with an initial message', async () => {
      const res = await request(app)
        .post('/api/v1/chat/conversations')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          recipientId: sellerUser._id.toString(),
          propertyId: testProperty._id.toString(),
          initialMessage: 'Hi, is this waterfront condo still available for a private site tour?',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();

      const conv = res.body.data;
      conversationId = conv._id;
      expect(conv.participants.map((p: any) => p._id?.toString() || p.toString())).toContain(buyerUser._id.toString());
      expect(conv.participants.map((p: any) => p._id?.toString() || p.toString())).toContain(sellerUser._id.toString());

      // DB verification
      const dbConv = await Conversation.findById(conversationId);
      expect(dbConv).not.toBeNull();
      expect(dbConv?.participants).toHaveLength(2);

      const dbMsg = await Message.findOne({ conversation: conversationId });
      expect(dbMsg).not.toBeNull();
      expect(dbMsg?.content).toContain('available for a private site tour');
    });

    it('should list conversations for the authenticated participant', async () => {
      const res = await request(app)
        .get('/api/v1/chat/conversations')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const conversations = Array.isArray(res.body.data) ? res.body.data : res.body.data.conversations;
      expect(conversations.some((c: any) => c._id === conversationId)).toBe(true);
    });

    it('should get conversation details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/chat/conversations/${conversationId}`)
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(conversationId);
    });

    it('should send a follow-up reply message from seller to buyer', async () => {
      const res = await request(app)
        .post(`/api/v1/chat/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          content: 'Yes! It is available this Saturday at 11 AM. Let me know if that works.',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.content).toContain('Saturday at 11 AM');

      // DB verification
      const dbMessages = await Message.find({ conversation: conversationId });
      expect(dbMessages.length).toBeGreaterThanOrEqual(2);
    });

    it('should retrieve conversation message history with pagination', async () => {
      const res = await request(app)
        .get(`/api/v1/chat/conversations/${conversationId}/messages?page=1&limit=20`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const messages = Array.isArray(res.body.data) ? res.body.data : res.body.data.messages;
      expect(messages.length).toBeGreaterThanOrEqual(2);
    });

    it('should mark conversation as read', async () => {
      const res = await request(app)
        .patch(`/api/v1/chat/conversations/${conversationId}/read`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify read status in DB
      const lastMessage = await Message.findOne({ conversation: conversationId }).sort({ createdAt: -1 });
      expect(lastMessage?.readBy.map((id) => id.toString())).toContain(buyerUser._id.toString());
    });

    it('should reject unauthorized bystander from accessing conversation messages (403/404)', async () => {
      const res = await request(app)
        .get(`/api/v1/chat/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${bystanderToken}`);

      expect([403, 404]).toContain(res.status);
    });

    it('should reject unauthenticated request to conversations (401)', async () => {
      const res = await request(app).get('/api/v1/chat/conversations');
      expect(res.status).toBe(401);
    });
  });

  // =========================================================================
  // DOMAIN 2: REVIEW & REPUTATION LIFECYCLE
  // =========================================================================
  describe('Review & Reputation Management', () => {
    let reviewId: string;

    it('should allow a buyer to submit a review on a property listing', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'property',
          targetId: testProperty._id.toString(),
          rating: 5,
          title: 'Exceptional Oceanfront Living',
          comment: 'The location, sunlight, and finishings in this condominium are truly top-notch.',
          isVerifiedBuyer: true,
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.rating).toBe(5);

      reviewId = res.body.data._id;

      // DB check
      const dbReview = await Review.findById(reviewId);
      expect(dbReview).not.toBeNull();
      expect(dbReview?.rating).toBe(5);
      expect(dbReview?.targetType).toBe('property');
      expect(dbReview?.targetId.toString()).toBe(testProperty._id.toString());
    });

    it('should list reviews for the specified target property', async () => {
      const res = await request(app)
        .get(`/api/v1/reviews?targetType=property&targetId=${testProperty._id.toString()}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const reviews = Array.isArray(res.body.data) ? res.body.data : res.body.data.reviews;
      expect(reviews.some((r: any) => r._id === reviewId)).toBe(true);
    });

    it('should allow another user to mark review as helpful', async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/${reviewId}/helpful`)
        .set('Authorization', `Bearer ${bystanderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbReview = await Review.findById(reviewId);
      expect(dbReview?.helpfulCount).toBe(1);
      expect(dbReview?.helpfulUsers.map((u) => u.toString())).toContain(bystanderUser._id.toString());
    });

    it('should allow the review author to update their review comment', async () => {
      const res = await request(app)
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          rating: 4,
          comment: 'Updated: Excellent condominium, though parking ramp can be tight for large SUVs.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbReview = await Review.findById(reviewId);
      expect(dbReview?.rating).toBe(4);
      expect(dbReview?.comment).toContain('tight for large SUVs');
    });

    it('should allow property owner to post an official reply to the review', async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/${reviewId}/reply`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          message: 'Thank you for your feedback! We have designated oversized parking slots in basement 1.',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);

      const dbReview = await Review.findById(reviewId);
      expect(dbReview?.reply).toBeDefined();
      expect(dbReview?.reply?.message).toContain('oversized parking slots');
      expect(dbReview?.reply?.repliedBy.toString()).toBe(sellerUser._id.toString());
    });

    it('should reject unauthorized user from replying to a review on another person property', async () => {
      const res = await request(app)
        .post(`/api/v1/reviews/${reviewId}/reply`)
        .set('Authorization', `Bearer ${bystanderToken}`)
        .send({
          message: 'Intruding reply should fail',
        });

      expect(res.status).toBe(403);
    });

    it('should reject review submission with out-of-bounds rating > 5 (400)', async () => {
      const res = await request(app)
        .post('/api/v1/reviews')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'property',
          targetId: testProperty._id.toString(),
          rating: 6,
          comment: 'Invalid out of bounds rating test',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthorized user from editing another person review (403)', async () => {
      const res = await request(app)
        .patch(`/api/v1/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${bystanderToken}`)
        .send({
          comment: 'Hacked comment attempt',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // DOMAIN 3: PUBLIC Q&A COMMUNITY KNOWLEDGE BASE
  // =========================================================================
  describe('Public Q&A Community Knowledge Base', () => {
    let questionId: string;
    let answerId: string;

    it('should allow a prospective buyer to ask a public question to a builder', async () => {
      const res = await request(app)
        .post('/api/v1/qa/questions')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'builder',
          targetId: testBuilder._id.toString(),
          title: 'What is the RERA possession timeline for Phase 2?',
          content: 'Can the developer confirm if the RERA completion date includes civil handover or full OC approval?',
          category: 'possession_timeline',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toContain('RERA possession timeline');

      questionId = res.body.data._id;

      // DB check
      const dbQ = await Question.findById(questionId);
      expect(dbQ).not.toBeNull();
      expect(dbQ?.status).toBe('open');
      expect(dbQ?.category).toBe('possession_timeline');
      expect(dbQ?.asker.toString()).toBe(buyerUser._id.toString());
    });

    it('should query questions for the target builder', async () => {
      const res = await request(app)
        .get(`/api/v1/qa/questions?targetType=builder&targetId=${testBuilder._id.toString()}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const questions = Array.isArray(res.body.data) ? res.body.data : res.body.data.questions;
      expect(questions.some((q: any) => q._id === questionId)).toBe(true);
    });

    it('should get single question detail by ID', async () => {
      const res = await request(app).get(`/api/v1/qa/questions/${questionId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(questionId);
    });

    it('should allow builder owner to submit an official answer', async () => {
      const res = await request(app)
        .post(`/api/v1/qa/questions/${questionId}/answers`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          content: 'Possession date committed under RERA is December 2026 including full Occupancy Certificate (OC).',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);

      const dbQ = await Question.findById(questionId);
      expect(dbQ?.answers.length).toBe(1);
      const ans = dbQ?.answers[0];
      expect(ans?.isOfficial).toBe(true);
      expect(ans?.authorRole).toBe('builder');
      expect(dbQ?.status).toBe('answered');
      answerId = ans!._id.toString();
    });

    it('should allow users to mark a question as helpful', async () => {
      const res = await request(app)
        .post(`/api/v1/qa/questions/${questionId}/helpful`)
        .set('Authorization', `Bearer ${bystanderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbQ = await Question.findById(questionId);
      expect(dbQ?.helpfulCount).toBe(1);
    });

    it('should allow question asker to accept the answer as accepted / best answer', async () => {
      const res = await request(app)
        .post(`/api/v1/qa/questions/${questionId}/answers/${answerId}/accept`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbQ = await Question.findById(questionId);
      const ans = dbQ?.answers.find((a) => a._id.toString() === answerId);
      expect(ans?.isAccepted).toBe(true);
    });

    it('should reject non-asker and non-admin from accepting answer (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/qa/questions/${questionId}/answers/${answerId}/accept`)
        .set('Authorization', `Bearer ${bystanderToken}`);

      expect(res.status).toBe(403);
    });

    it('should fetch Q&A statistics for the target entity', async () => {
      const res = await request(app).get(`/api/v1/qa/stats/builder/${testBuilder._id.toString()}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should reject question submission with missing required fields (400)', async () => {
      const res = await request(app)
        .post('/api/v1/qa/questions')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          targetType: 'builder',
          targetId: testBuilder._id.toString(),
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject answering non-existent question (404)', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .post(`/api/v1/qa/questions/${nonExistentId}/answers`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          content: 'Answering a ghost question should fail',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // DOMAIN 4: SUPPORT TICKETS & SLA ESCALATION LIFECYCLE
  // =========================================================================
  describe('Support Tickets & SLA Escalation', () => {
    let ticketDbId: string;
    let ticketCode: string;

    it('should allow authenticated user to submit a support ticket', async () => {
      const res = await request(app)
        .post('/api/v1/support/tickets')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          name: buyerUser.name,
          email: buyerUser.email,
          subject: 'Payment verification inquiry for listing upgrade',
          category: 'billing',
          priority: 'high',
          message: 'My transaction succeeded but invoice generated has a slight delay in email dispatch.',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ticketId).toBeDefined();
      expect(res.body.data.status).toBe('open');

      ticketDbId = res.body.data._id;
      ticketCode = res.body.data.ticketId;

      // DB check
      const dbTicket = await SupportTicket.findById(ticketDbId);
      expect(dbTicket).not.toBeNull();
      expect(dbTicket?.priority).toBe('high');
      expect(dbTicket?.category).toBe('billing');
      expect(dbTicket?.slaDueAt).toBeDefined();
    });

    it('should fetch user support tickets', async () => {
      const res = await request(app)
        .get('/api/v1/support/tickets/my-tickets')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const tickets = Array.isArray(res.body.data) ? res.body.data : res.body.data.tickets;
      expect(tickets.some((t: any) => t._id === ticketDbId)).toBe(true);
    });

    it('should get ticket details by ID', async () => {
      const res = await request(app)
        .get(`/api/v1/support/tickets/${ticketDbId}`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.ticketId).toBe(ticketCode);
    });

    it('should add reply to support ticket', async () => {
      const res = await request(app)
        .post(`/api/v1/support/tickets/${ticketDbId}/reply`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          message: 'Attaching bank reference number TXN-893248923 for immediate reconciliation.',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);

      const dbTicket = await SupportTicket.findById(ticketDbId);
      expect(dbTicket?.responses.length).toBeGreaterThanOrEqual(1);
    });

    it('should escalate support ticket priority', async () => {
      const res = await request(app)
        .post(`/api/v1/support/tickets/${ticketDbId}/escalate`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          reason: 'Time-sensitive auction bidding starts in 2 hours, urgent resolution needed.',
          level: 2,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbTicket = await SupportTicket.findById(ticketDbId);
      expect(dbTicket?.isEscalated).toBe(true);
      expect(dbTicket?.escalationLevel).toBe(2);
      expect(dbTicket?.escalationReason).toContain('Time-sensitive auction');
    });

    it('should allow admin to list all support tickets', async () => {
      const res = await request(app)
        .get('/api/v1/support/admin/tickets')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const tickets = Array.isArray(res.body.data) ? res.body.data : res.body.data.tickets;
      expect(tickets.some((t: any) => t._id === ticketDbId)).toBe(true);
    });

    it('should reject non-admin from listing admin support tickets (403)', async () => {
      const res = await request(app)
        .get('/api/v1/support/admin/tickets')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(403);
    });

    it('should allow admin to view SLA breached tickets', async () => {
      const res = await request(app)
        .get('/api/v1/support/admin/tickets/sla-breached')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it('should allow admin or support staff to update ticket status to resolved', async () => {
      const res = await request(app)
        .patch(`/api/v1/support/tickets/${ticketDbId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'resolved',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const dbTicket = await SupportTicket.findById(ticketDbId);
      expect(dbTicket?.status).toBe('resolved');
    });

    it('should reject standard buyer from updating ticket status (403)', async () => {
      const res = await request(app)
        .patch(`/api/v1/support/tickets/${ticketDbId}/status`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          status: 'closed',
        });

      expect(res.status).toBe(403);
    });

    it('should reject ticket creation with missing required fields (400)', async () => {
      const res = await request(app)
        .post('/api/v1/support/tickets')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          category: 'billing',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthorized user from viewing another user private ticket via IDOR check (403)', async () => {
      const res = await request(app)
        .get(`/api/v1/support/tickets/${ticketDbId}`)
        .set('Authorization', `Bearer ${bystanderToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject ticket detail retrieval for non-existent ticket ID (404)', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .get(`/api/v1/support/tickets/${nonExistentId}`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
