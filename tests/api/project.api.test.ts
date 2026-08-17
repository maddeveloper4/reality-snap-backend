import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Project Endpoints Supertest with Real MongoDB Container', () => {
  let builder1Token: string;
  let builder1UserId: string;
  let builder1Id: string;

  let builder2Token: string;
  let builder2Id: string;

  let adminToken: string;

  let projectId: string;
  let projectSlug: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Builder 1
    const b1Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Prestige Developer',
      email: 'prestige@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    builder1Token = b1Res.body.data.accessToken;
    builder1UserId = b1Res.body.data.user._id || b1Res.body.data.user.id;

    // Create Builder 1 profile
    const b1ProfRes = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        name: 'Prestige Group',
        city: 'Bangalore',
        description: 'Leading real estate builder',
      });
    builder1Id = b1ProfRes.body.data._id || b1ProfRes.body.data.id;

    // 2. Register Builder 2 (Competitor)
    const b2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Godrej Properties',
      email: 'godrej@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    builder2Token = b2Res.body.data.accessToken;

    // Create Builder 2 profile
    const b2ProfRes = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builder2Token}`)
      .send({
        name: 'Godrej Group',
        city: 'Mumbai',
        description: 'Pioneer developer',
      });
    builder2Id = b2ProfRes.body.data._id || b2ProfRes.body.data.id;

    // 3. Register Admin User and promote to admin
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'System Admin',
      email: 'admin.proj@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin.proj@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/projects - should reject unauthorized builder creation (IDOR prevention)', async () => {
    // Builder 1 attempting to create project under Builder 2 profile
    const response = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        name: 'Malicious Project Assignment',
        builder: builder2Id,
        description: 'Attempting to inject project into competitor profile',
        projectType: 'residential',
        status: 'under_construction',
        address: {
          locality: 'Whitefield',
          city: 'Bangalore',
          state: 'Karnataka',
        },
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toContain('Unauthorized');
  });

  it('POST /api/v1/projects - should allow builder to create project under their own profile', async () => {
    const payload = {
      name: 'Prestige Lakeside Habitat',
      builder: builder1Id,
      description: 'Luxury sprawling township overlooking scenic lake with Disney theme.',
      projectType: 'residential',
      status: 'under_construction',
      address: {
        locality: 'Varthur',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560087',
      },
      location: {
        type: 'Point',
        coordinates: [77.7499, 12.9382],
      },
      amenities: ['Clubhouse', 'Swimming Pool', 'Tennis Court', 'Golf Putting'],
      unitConfigurations: [
        {
          name: '2 BHK Luxury',
          minAreaSqFt: 1195,
          maxAreaSqFt: 1250,
          minPrice: 8500000,
          maxPrice: 9500000,
        },
        {
          name: '3 BHK Premium',
          minAreaSqFt: 1650,
          maxAreaSqFt: 1800,
          minPrice: 13500000,
          maxPrice: 15500000,
        },
      ],
      media: [
        {
          url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00',
          caption: 'Elevation View',
          order: 0,
        },
      ],
      isFeatured: true,
    };

    const response = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${builder1Token}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.name).toBe('Prestige Lakeside Habitat');
    expect(response.body.data.slug).toBeDefined();

    projectId = response.body.data._id || response.body.data.id;
    projectSlug = response.body.data.slug;
  });

  it('GET /api/v1/projects - should list projects with query filters', async () => {
    const response = await request(app).get('/api/v1/projects?city=Bangalore&projectType=residential');

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    expect(response.body.meta).toBeDefined();
    expect(response.body.meta.total).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/projects/:id - should fetch project by ID with populated builder', async () => {
    const response = await request(app).get(`/api/v1/projects/${projectId}`);

    expect(response.status).toBe(200);
    expect(response.body.data._id).toBe(projectId);
    expect(response.body.data.builder).toBeDefined();
    expect(response.body.data.builder.name).toBe('Prestige Group');
  });

  it('GET /api/v1/projects/slug/:slug - should fetch project by slug', async () => {
    const response = await request(app).get(`/api/v1/projects/slug/${projectSlug}`);

    expect(response.status).toBe(200);
    expect(response.body.data.slug).toBe(projectSlug);
    expect(response.body.data.name).toBe('Prestige Lakeside Habitat');
  });

  it('PATCH /api/v1/projects/:id - should prevent competitor from modifying project (IDOR)', async () => {
    const response = await request(app)
      .patch(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${builder2Token}`)
      .send({
        name: 'Defaced Project Title',
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toContain('Unauthorized');
  });

  it('PATCH /api/v1/projects/:id - should allow owner to update their project', async () => {
    const response = await request(app)
      .patch(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        description: 'Updated township description with newest possession schedule.',
        status: 'ready_to_move',
      });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ready_to_move');
    expect(response.body.data.description).toContain('Updated township');
  });

  it('POST /api/v1/leads - should assign project lead to the project builder owner', async () => {
    const leadRes = await request(app).post('/api/v1/leads').send({
      name: 'Ravi Kumar',
      email: 'ravikumar@example.com',
      phone: '9888877777',
      project: projectId,
      message: 'Interested in booking a 3 BHK apartment.',
    });

    expect(leadRes.status).toBe(201);
    expect(leadRes.body.data.assignedTo).toBe(builder1UserId);
  });

  it('PATCH /api/v1/projects/:id - should allow admin to update any project', async () => {
    const response = await request(app)
      .patch(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        isFeatured: true,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.isFeatured).toBe(true);
  });

  it('DELETE /api/v1/projects/:id - should prevent competitor from deleting project (IDOR)', async () => {
    const response = await request(app)
      .delete(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${builder2Token}`);

    expect(response.status).toBe(403);
  });

  it('DELETE /api/v1/projects/:id - should allow owner to delete their project', async () => {
    const response = await request(app)
      .delete(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${builder1Token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toContain('deleted successfully');

    // Confirm deletion
    const getRes = await request(app).get(`/api/v1/projects/${projectId}`);
    expect(getRes.status).toBe(404);
  });
});
