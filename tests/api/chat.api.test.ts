import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Chat & Messaging Supertest with Real MongoDB Container', () => {
  let user1Token: string;
  let user1Id: string;
  let user2Token: string;
  let user2Id: string;
  let conversationId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const u1Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Buyer',
      email: 'alicebuyer@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    user1Token = u1Res.body.data.accessToken;
    user1Id = u1Res.body.data.user.id || u1Res.body.data.user._id;

    const u2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob Seller',
      email: 'bobseller@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    user2Token = u2Res.body.data.accessToken;
    user2Id = u2Res.body.data.user.id || u2Res.body.data.user._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/chat/conversations - start conversation with user', async () => {
    const response = await request(app)
      .post('/api/v1/chat/conversations')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        recipientId: user2Id,
        initialMessage: 'Hi Bob! Is the villa in Jubilee Hills still available?',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data._id || response.body.data.id).toBeDefined();
    expect(response.body.data.participants.length).toBe(2);
    expect(response.body.data.participants[0].name).toBeDefined();
    expect(response.body.data.participants[1].name).toBeDefined();
    conversationId = response.body.data._id || response.body.data.id;
  });

  it('GET /api/v1/chat/conversations - fetch active conversations for user', async () => {
    const response = await request(app)
      .get('/api/v1/chat/conversations')
      .set('Authorization', `Bearer ${user2Token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    expect(response.body.data[0].participants[0].name).toBeDefined();
  });

  it('POST /api/v1/chat/conversations/:id/messages - send message in conversation', async () => {
    const response = await request(app)
      .post(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        content: 'Hi Alice! Yes, it is available for viewing this weekend.',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.content).toBe('Hi Alice! Yes, it is available for viewing this weekend.');
    expect(response.body.data.sender.name).toBe('Bob Seller');
  });

  it('GET /api/v1/chat/conversations/:id/messages - fetch conversation messages', async () => {
    const response = await request(app)
      .get(`/api/v1/chat/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${user1Token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(2);
    expect(response.body.data[0].sender.name).toBeDefined();
  });

  it('PATCH /api/v1/chat/conversations/:id/read - mark conversation as read', async () => {
    const response = await request(app)
      .patch(`/api/v1/chat/conversations/${conversationId}/read`)
      .set('Authorization', `Bearer ${user1Token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });
});

