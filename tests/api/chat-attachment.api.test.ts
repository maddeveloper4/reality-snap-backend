import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Chat Attachment & File Upload Endpoints', () => {
  let buyerToken: string;
  let agentToken: string;
  let agentId: string;
  let conversationId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Register Buyer
    const buyerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Chat Buyer Attachment',
      email: 'chatbuyerattach@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerRes.body.data.accessToken;

    // Register Agent
    const agentRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Chat Agent Attachment',
      email: 'chatagentattach@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agentToken = agentRes.body.data.accessToken;
    agentId = agentRes.body.data.user?.id || agentRes.body.data.user?._id;

    // Start Conversation
    const convRes = await request(app)
      .post('/api/v1/chat/conversations')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        recipientId: agentId,
        initialMessage: 'Hello, can you send the property blueprint?',
      });
    conversationId = convRes.body.data?._id || convRes.body.data?.id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Chat Attachment Upload', () => {
    it('should upload a PDF attachment to an existing conversation', async () => {
      const fileBuffer = Buffer.from('%PDF-1.4 mock pdf data for floorplan');

      const res = await request(app)
        .post(`/api/v1/chat/conversations/${conversationId}/attachment`)
        .set('Authorization', `Bearer ${agentToken}`)
        .field('caption', 'Here is the requested 3BHK blueprint PDF')
        .attach('file', fileBuffer, 'blueprint_3bhk.pdf');

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.content).toBe('Here is the requested 3BHK blueprint PDF');
      expect(res.body.data.attachments).toBeDefined();
      expect(res.body.data.attachments).toHaveLength(1);
      expect(res.body.data.attachments[0].fileName).toBe('blueprint_3bhk.pdf');
    });

    it('should retrieve conversation messages history containing attachment', async () => {
      const res = await request(app)
        .get(`/api/v1/chat/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
    });

    it('should reject attachment upload when no file is attached', async () => {
      const res = await request(app)
        .post(`/api/v1/chat/conversations/${conversationId}/attachment`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ caption: 'Missing file payload' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });
});
