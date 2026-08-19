import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Builder Awards & Accreditations Endpoints', () => {
  let builderToken: string;
  let adminToken: string;
  let builderId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register builder owner
    const builderUser = await request(app).post('/api/v1/auth/register').send({
      name: 'Builder Owner',
      email: 'builderowner@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    builderToken = builderUser.body.data.accessToken;

    // 2. Register admin
    const adminUser = await request(app).post('/api/v1/auth/register').send({
      name: 'Platform Admin',
      email: 'adminaward@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    // Promote to admin in database container
    const { User } = await import('../../src/modules/user/user.model');
    await User.updateOne({ email: 'adminaward@example.com' }, { role: 'admin' });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'adminaward@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;

    // 3. Create builder entity
    const builderRes = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builderToken}`)
      .send({
        name: 'Aparna Constructions',
        city: 'Hyderabad',
        description: 'Pioneering gated communities and luxury towers across South India.',
        establishedYear: 1996,
      });
    builderId = builderRes.body.data._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Builder Awards Lifecycle', () => {
    let awardId: string;

    it('should add an award to builder profile', async () => {
      const res = await request(app)
        .post(`/api/v1/builders/${builderId}/awards`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          title: 'IGBC Platinum Green Building Award',
          issuedBy: 'Indian Green Building Council',
          year: 2024,
          category: 'sustainability',
          certificateUrl: 'https://example.com/certificates/igbc-platinum.pdf',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.award).toBeDefined();
      expect(res.body.data.award.title).toBe('IGBC Platinum Green Building Award');
      expect(res.body.data.award.isVerified).toBe(false);

      awardId = res.body.data.award._id;
    });

    it('should allow admin to verify the builder award', async () => {
      const res = await request(app)
        .patch(`/api/v1/builders/${builderId}/awards/${awardId}/verify`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          isVerified: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isVerified).toBe(true);

      // Verify on public builder detail endpoint
      const detailRes = await request(app).get(`/api/v1/builders/${builderId}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.awards).toHaveLength(1);
      expect(detailRes.body.data.awards[0].isVerified).toBe(true);
    });

    it('should allow builder owner to remove an award', async () => {
      const res = await request(app)
        .delete(`/api/v1/builders/${builderId}/awards/${awardId}`)
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const detailRes = await request(app).get(`/api/v1/builders/${builderId}`);
      expect(detailRes.body.data.awards).toHaveLength(0);
    });
  });
});
