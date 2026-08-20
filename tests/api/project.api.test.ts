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
  let project2Id: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();
    const timestamp = Date.now();

    // 1. Register Builder 1
    const b1Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Prestige Developer',
      email: `prestige.proj.${timestamp}@example.com`,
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
        name: 'Prestige Group Proj',
        city: 'Bangalore',
        description: 'Leading real estate builder',
      });
    builder1Id = b1ProfRes.body.data._id || b1ProfRes.body.data.id;

    // 2. Register Builder 2 (Competitor)
    const b2Res = await request(app).post('/api/v1/auth/register').send({
      name: 'Godrej Properties',
      email: `godrej.proj.${timestamp}@example.com`,
      password: 'Password123!',
      role: 'builder',
    });
    builder2Token = b2Res.body.data.accessToken;

    // Create Builder 2 profile
    const b2ProfRes = await request(app)
      .post('/api/v1/builders')
      .set('Authorization', `Bearer ${builder2Token}`)
      .send({
        name: 'Godrej Group Proj',
        city: 'Mumbai',
        description: 'Pioneer developer',
      });
    builder2Id = b2ProfRes.body.data._id || b2ProfRes.body.data.id;

    // 3. Register Admin User and promote to admin
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'System Admin',
      email: `admin.proj.${timestamp}@example.com`,
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: `admin.proj.${timestamp}@example.com`,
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

  it('POST /api/v1/projects - should successfully create a rich project under own builder profile', async () => {
    const payload = {
      name: 'Prestige Lakeside Habitat',
      builder: builder1Id,
      description: 'Massive luxury township overlooking scenic Varthur lake.',
      projectType: 'residential',
      status: 'under_construction',
      possessionDate: '2027-12-31T00:00:00.000Z',
      reraNumber: 'PRM/KA/RERA/1251/310/PR/170915/000234',
      reraDetails: {
        reraNumber: 'PRM/KA/RERA/1251/310/PR/170915/000234',
        reraState: 'Karnataka',
        reraApproved: true,
      },
      location: {
        type: 'Point',
        coordinates: [77.7499, 12.9382],
      },
      parcelPolygon: {
        type: 'Polygon',
        coordinates: [
          [
            [77.749, 12.937],
            [77.751, 12.937],
            [77.751, 12.939],
            [77.749, 12.939],
            [77.749, 12.937],
          ],
        ],
      },
      address: {
        locality: 'Varthur',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560087',
      },
      amenities: ['Clubhouse', 'Swimming Pool', 'Tennis Court', 'Gym'],
      unitConfigurations: [
        {
          name: '2 BHK Luxury',
          minAreaSqFt: 1195,
          maxAreaSqFt: 1250,
          minPrice: 8500000,
          maxPrice: 9500000,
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
    expect(response.body.data.parcelAreaSqm).toBeGreaterThan(0);

    projectId = response.body.data._id || response.body.data.id;
    projectSlug = response.body.data.slug;

    // Also create a second project for Builder 2 for comparison tests
    const p2Res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${builder2Token}`)
      .send({
        name: 'Godrej Palm Grove',
        builder: builder2Id,
        description: 'Premium resort-style apartments in top locality.',
        projectType: 'residential',
        status: 'ready_to_move',
        address: { locality: 'Kharadi', city: 'Pune', state: 'Maharashtra' },
        amenities: ['Gym', 'Badminton Court', 'Clubhouse'],
        unitConfigurations: [
          { name: '3 BHK', minAreaSqFt: 1500, maxAreaSqFt: 1800, minPrice: 12000000, maxPrice: 14500000 },
        ],
        media: [{ url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00', order: 0 }],
      });

    expect(p2Res.status).toBe(201);
    project2Id = p2Res.body.data._id || p2Res.body.data.id;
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
    expect(response.body.data.builder.name).toBe('Prestige Group Proj');
  });

  it('GET /api/v1/projects/slug/:slug - should fetch project by slug', async () => {
    const response = await request(app).get(`/api/v1/projects/slug/${projectSlug}`);

    expect(response.status).toBe(200);
    expect(response.body.data.slug).toBe(projectSlug);
    expect(response.body.data.name).toBe('Prestige Lakeside Habitat');
  });

  it('POST /api/v1/projects/:id/milestones - should allow owner to add milestone and update it', async () => {
    const mRes = await request(app)
      .post(`/api/v1/projects/${projectId}/milestones`)
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        title: 'Excavation & Substructure',
        description: 'Completed basement foundations and drainage work.',
        targetDate: '2026-11-30T00:00:00.000Z',
        status: 'completed',
        order: 1,
      });

    expect(mRes.status).toBe(201);
    expect(mRes.body.data.title).toBe('Excavation & Substructure');
    const milestoneId = mRes.body.data._id;

    // Update milestone
    const updateRes = await request(app)
      .patch(`/api/v1/projects/${projectId}/milestones/${milestoneId}`)
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        title: 'Excavation & Phase 1 Substructure (Verified)',
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.title).toContain('Verified');
  });

  it('POST /api/v1/projects/:id/floor-plans & bank-partners - should manage sub-resources', async () => {
    // Floor plan
    const fpRes = await request(app)
      .post(`/api/v1/projects/${projectId}/floor-plans`)
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        configurationName: '2 BHK Luxury East Facing',
        superBuiltUpAreaSqFt: 1250,
        carpetAreaSqFt: 980,
        bedrooms: 2,
        bathrooms: 2,
        floorPlanImage: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00',
        startingPrice: 8500000,
      });

    expect(fpRes.status).toBe(201);
    expect(fpRes.body.data.configurationName).toBe('2 BHK Luxury East Facing');

    // Bank partner
    const bpRes = await request(app)
      .post(`/api/v1/projects/${projectId}/bank-partners`)
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        name: 'HDFC Home Loans',
        maxLoanPercentage: 80,
        startingRoi: 8.5,
        preApproved: true,
      });

    expect(bpRes.status).toBe(201);
    expect(bpRes.body.data.name).toBe('HDFC Home Loans');
  });

  it('POST /api/v1/projects/:id/visit - should allow buyer to schedule a site visit and view in builder portal', async () => {
    const visitRes = await request(app)
      .post(`/api/v1/projects/${projectId}/visit`)
      .send({
        name: 'Amitabh Sharma',
        email: 'amitabh@example.com',
        phone: '9988776655',
        preferredDate: '2026-09-15',
        preferredTimeSlot: '11:00 AM - 01:00 PM',
        attendeesCount: 3,
        notes: 'Would like to view master bedroom layouts.',
      });

    expect(visitRes.status).toBe(201);
    expect(visitRes.body.data.status).toBe('scheduled');
    const visitId = visitRes.body.data._id;

    // Builder viewing scheduled visits
    const listRes = await request(app)
      .get(`/api/v1/projects/${projectId}/visits`)
      .set('Authorization', `Bearer ${builder1Token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);

    // Builder updates visit status to completed
    const patchRes = await request(app)
      .patch(`/api/v1/projects/${projectId}/visits/${visitId}`)
      .set('Authorization', `Bearer ${builder1Token}`)
      .send({
        status: 'completed',
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('completed');
  });

  it('POST /api/v1/projects/compare - should compare multiple projects side by side', async () => {
    const compareRes = await request(app)
      .post('/api/v1/projects/compare')
      .send({
        projectIds: [projectId, project2Id],
      });

    expect(compareRes.status).toBe(200);
    expect(compareRes.body.data.projects).toHaveLength(2);
    expect(compareRes.body.data.comparisonMatrix.totalCompared).toBe(2);
    expect(compareRes.body.data.comparisonMatrix.allAvailableAmenities).toContain('Clubhouse');
  });

  it('POST /api/v1/projects/search-polygon - should search projects within polygon boundaries', async () => {
    const polygon = [
      [77.74, 12.93],
      [77.76, 12.93],
      [77.76, 12.95],
      [77.74, 12.95],
      [77.74, 12.93],
    ];

    const polyRes = await request(app)
      .post('/api/v1/projects/search-polygon')
      .send({
        polygon,
        projectType: 'residential',
      });

    expect(polyRes.status).toBe(200);
    expect(Array.isArray(polyRes.body.data)).toBe(true);
    expect(polyRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/projects/:id/brochure - should stream valid PDF brochure binary download', async () => {
    const brochureRes = await request(app).get(`/api/v1/projects/${projectId}/brochure`);

    expect(brochureRes.status).toBe(200);
    expect(brochureRes.header['content-type']).toContain('application/pdf');
    expect(brochureRes.header['content-disposition']).toContain('attachment');
    expect(brochureRes.body.toString('utf-8')).toContain('%PDF-1.4');
  });

  it('GET /api/v1/projects/:id/analytics - should return analytics for owner', async () => {
    const analyticsRes = await request(app)
      .get(`/api/v1/projects/${projectId}/analytics`)
      .set('Authorization', `Bearer ${builder1Token}`);

    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.viewsCount).toBeGreaterThanOrEqual(1);
    expect(analyticsRes.body.data.siteVisitsCount).toBeGreaterThanOrEqual(1);
    expect(analyticsRes.body.data.visitsByStatus).toBeDefined();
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
