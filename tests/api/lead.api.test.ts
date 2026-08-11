import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Lead Inquiries Supertest with Real MongoDB Container', () => {
  let token: string;
  let propertyId: string;
  let leadId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Agent Owner',
      email: 'agentowner@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    token = regRes.body.data.accessToken;

    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Commercial Office Space Hitec City',
        description: 'Prime location commercial property available for lease.',
        price: 85000,
        listingType: 'lease',
        propertyType: 'office',
        address: {
          locality: 'Hitec City',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        location: {
          type: 'Point',
          coordinates: [78.38, 17.44],
        },
        features: {
          areaSqFt: 2500,
        },
      });

    if (propRes.body && propRes.body.data) {
      propertyId = propRes.body.data._id || propRes.body.data.id;
    }
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/leads - submit property lead inquiry', async () => {
    const payload: Record<string, any> = {
      name: 'Interested Buyer',
      email: 'buyer@example.com',
      phone: '9988776655',
      message: 'Is this office space available for immediate possession?',
    };
    if (propertyId) {
      payload.property = propertyId;
    } else {
      payload.project = '507f1f77bcf86cd799439011';
    }

    const response = await request(app).post('/api/v1/leads').send(payload);

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe('Interested Buyer');
    leadId = response.body.data._id || response.body.data.id;
  });

  it('GET /api/v1/leads/my-leads - fetch assigned leads', async () => {
    const response = await request(app)
      .get('/api/v1/leads/my-leads')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('PATCH /api/v1/leads/:id/status - update lead pipeline status', async () => {
    if (!leadId) return;
    const response = await request(app)
      .patch(`/api/v1/leads/${leadId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'contacted',
        notes: 'Followed up via phone call.',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('contacted');
  });
});
