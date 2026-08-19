import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Agent Team & Agency Hierarchy Endpoints', () => {
  let agentToken: string;
  let agentId: string;
  let memberId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // Register Agent
    const agentRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Lead Agency Agent',
      email: 'leadagent@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    agentToken = agentRes.body.data.accessToken;

    // Create Agent Profile
    const profileRes = await request(app)
      .post('/api/v1/agents')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        agencyName: 'Apex Realty Group',
        teamName: 'Apex Advisory Team',
        city: 'Hyderabad',
        operatingLocalities: ['Gachibowli', 'Hitech City'],
      });
    agentId = profileRes.body.data._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Agent Team CRUD & Hierarchy', () => {
    it('should add a sub-agent / team member to agent profile', async () => {
      const res = await request(app)
        .post(`/api/v1/agents/${agentId}/team`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          name: 'Rohan Sharma',
          role: 'junior_agent',
          email: 'rohan@apexrealty.com',
          phone: '+919876543210',
          designation: 'Commercial Property Associate',
          dealsClosed: 6,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.member.name).toBe('Rohan Sharma');
      expect(res.body.data.member.role).toBe('junior_agent');
      expect(res.body.data.teamSize).toBe(1);
      memberId = res.body.data.member._id;
    });

    it('should get team roster for an agent profile (public/cached)', async () => {
      const res = await request(app).get(`/api/v1/agents/${agentId}/team`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.teamName).toBe('Apex Advisory Team');
      expect(res.body.data.teamSize).toBe(1);
      expect(res.body.data.teamMembers).toHaveLength(1);
      expect(res.body.data.teamMembers[0].name).toBe('Rohan Sharma');
    });

    it('should update team member designation and closed deals', async () => {
      const res = await request(app)
        .patch(`/api/v1/agents/${agentId}/team/${memberId}`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          designation: 'Senior Commercial Lead',
          dealsClosed: 12,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.member.designation).toBe('Senior Commercial Lead');
      expect(res.body.data.member.dealsClosed).toBe(12);
    });

    it('should remove team member from agent roster', async () => {
      const res = await request(app)
        .delete(`/api/v1/agents/${agentId}/team/${memberId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.teamSize).toBe(0);
    });
  });
});
