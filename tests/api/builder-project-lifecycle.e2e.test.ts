import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Builder } from '../../src/modules/builder/builder.model';
import { Project } from '../../src/modules/project/project.model';

describe('E2E: Commercial Projects & Builder Lifecycle Suite', () => {
  const timestamp = Date.now();

  const builderUserCredentials = {
    name: `Prestige Master Builder ${timestamp}`,
    email: `builder.${timestamp}@test.realitysnap.com`,
    password: 'BuilderSecure123!',
    phone: '+919876500112',
    role: 'builder' as const,
  };

  const regularBuyerCredentials = {
    name: `Unauthorized Buyer ${timestamp}`,
    email: `buyer.${timestamp}@test.realitysnap.com`,
    password: 'BuyerSecure123!',
    phone: '+919876500999',
    role: 'buyer' as const,
  };

  let builderToken: string;
  let builderUserId: string;

  let buyerToken: string;

  let createdBuilderId: string;
  let createdProjectId: string;
  let projectSlug: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Builder User
    const regBuilderRes = await request(app)
      .post('/api/v1/auth/register')
      .send(builderUserCredentials);
    builderToken = regBuilderRes.body.data.accessToken;
    builderUserId = regBuilderRes.body.data.user._id;

    // 2. Register Regular Buyer User
    const regBuyerRes = await request(app)
      .post('/api/v1/auth/register')
      .send(regularBuyerCredentials);
    buyerToken = regBuyerRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.clearDatabase();
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // 1. BUILDER PROFILE ONBOARDING & GOVERNANCE
  // =========================================================================
  describe('1. Builder Profile Onboarding & Authorization', () => {
    const builderProfilePayload = {
      name: `Prestige Estates Infra ${timestamp}`,
      city: 'Hyderabad',
      description: 'Premier commercial and luxury residential real estate developer in South India.',
      establishedYear: 1998,
      contactEmail: `contact.${timestamp}@prestige.com`,
      contactPhone: '+914012345678',
      website: 'https://prestige-estates-test.com',
      services: ['Residential Towers', 'Commercial Hubs', 'Luxury Villas'],
    };

    it('should reject builder profile creation by unauthorized non-builder role (403)', async () => {
      const res = await request(app)
        .post('/api/v1/builders')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send(builderProfilePayload);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject builder profile creation with missing required fields (400)', async () => {
      const res = await request(app)
        .post('/api/v1/builders')
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          description: 'Missing name and city',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully create Builder profile under authenticated builder account (201)', async () => {
      const res = await request(app)
        .post('/api/v1/builders')
        .set('Authorization', `Bearer ${builderToken}`)
        .send(builderProfilePayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('_id');

      createdBuilderId = res.body.data._id;
      expect(res.body.data.name).toBe(builderProfilePayload.name);
      expect(res.body.data.city).toBe('Hyderabad');

      // Database Verification
      const dbBuilder = await Builder.findById(createdBuilderId);
      expect(dbBuilder).not.toBeNull();
      expect(dbBuilder?.owner?.toString()).toBe(builderUserId.toString());
      expect(dbBuilder?.name).toBe(builderProfilePayload.name);
    });

    it('should retrieve self builder profile via /api/v1/builders/my-profile (200)', async () => {
      const res = await request(app)
        .get('/api/v1/builders/my-profile')
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdBuilderId);
    });

    it('should list builders in public catalogue (200)', async () => {
      const res = await request(app).get('/api/v1/builders');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((b: any) => b._id === createdBuilderId)).toBe(true);
    });

    it('should retrieve builder profile by ID (200)', async () => {
      const res = await request(app).get(`/api/v1/builders/${createdBuilderId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdBuilderId);
      expect(res.body.data.name).toBe(builderProfilePayload.name);
    });
  });

  // =========================================================================
  // 2. BUILDER AWARDS & ACCREDITATIONS
  // =========================================================================
  describe('2. Builder Awards & Accreditations', () => {
    it('should add award to builder profile (200 or 201)', async () => {
      const res = await request(app)
        .post(`/api/v1/builders/${createdBuilderId}/awards`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          title: 'Excellence in High-Rise Architecture',
          issuedBy: 'Indian Green Building Council',
          year: 2024,
          category: 'architecture',
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);

      // Verify award in MongoDB
      const dbBuilder = await Builder.findById(createdBuilderId);
      expect(dbBuilder?.awards).toBeDefined();
      expect(dbBuilder?.awards?.length).toBeGreaterThanOrEqual(1);
    });

    it('should update builder details via PATCH /api/v1/builders/:id (200)', async () => {
      const res = await request(app)
        .patch(`/api/v1/builders/${createdBuilderId}`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          happyCustomers: 1250,
          contactPhone: '+914099887766',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.happyCustomers).toBe(1250);
    });
  });

  // =========================================================================
  // 3. COMMERCIAL PROJECT CREATION & SPECIFICATIONS
  // =========================================================================
  describe('3. Commercial Project Creation & Specifications', () => {
    const projectPayload = {
      name: `Prestige Sky Residences ${timestamp}`,
      description: 'Ultra-luxury high-rise residential gated township with panoramic lake views and world-class sports amenities.',
      projectType: 'residential',
      status: 'under_construction',
      priceRange: {
        min: 15000000,
        max: 35000000,
      },
      address: {
        locality: 'Financial District',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500075',
        country: 'India',
      },
      location: {
        type: 'Point',
        coordinates: [78.3489, 17.4156],
      },
      totalUnits: 320,
      availableUnits: 145,
      reraNumber: 'P02400009876',
    };

    it('should reject project creation by non-builder user (403)', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          ...projectPayload,
          builder: createdBuilderId,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject project creation without authentication (401)', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .send({
          ...projectPayload,
          builder: createdBuilderId,
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should successfully create project under builder (201)', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          ...projectPayload,
          builder: createdBuilderId,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('_id');
      expect(res.body.data).toHaveProperty('slug');

      createdProjectId = res.body.data._id;
      projectSlug = res.body.data.slug;

      expect(res.body.data.name).toBe(projectPayload.name);
      expect(res.body.data.projectType).toBe('residential');
      expect(res.body.data.status).toBe('under_construction');

      // Database Verification
      const dbProject = await Project.findById(createdProjectId);
      expect(dbProject).not.toBeNull();
      expect(dbProject?.name).toBe(projectPayload.name);
      expect(dbProject?.builder?.toString()).toBe(createdBuilderId.toString());
      expect(dbProject?.reraNumber).toBe('P02400009876');
    });
  });

  // =========================================================================
  // 4. PROJECT FLOOR PLANS & MILESTONES
  // =========================================================================
  describe('4. Project Floor Plans & Milestones', () => {
    it('should add construction milestone to project (200 or 201)', async () => {
      const res = await request(app)
        .post(`/api/v1/projects/${createdProjectId}/milestones`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          title: 'Tower A - 15th Floor Slab Casted',
          description: 'Structural concrete casting completed on schedule.',
          completionPercentage: 55,
          targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
    });

    it('should add floor plan unit layout to project (200 or 201)', async () => {
      const res = await request(app)
        .post(`/api/v1/projects/${createdProjectId}/floor-plans`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          configurationName: '3BHK Luxury Lake View Unit',
          floorPlanImage: 'https://example.com/floor-plan-3bhk.jpg',
          carpetAreaSqFt: 1950,
          startingPrice: 18500000,
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.success).toBe(true);
    });
  });

  // =========================================================================
  // 5. PROJECT CATALOGUE, SEARCH & SLUG RETRIEVAL
  // =========================================================================
  describe('5. Project Discovery, Search & Slug Retrieval', () => {
    it('should retrieve project by ID with populated builder details (200)', async () => {
      const res = await request(app).get(`/api/v1/projects/${createdProjectId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdProjectId);
      expect(res.body.data.builder).toBeDefined();
    });

    it('should retrieve project by slug (200)', async () => {
      const res = await request(app).get(`/api/v1/projects/slug/${projectSlug}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdProjectId);
    });

    it('should list projects in catalogue with status filter (200)', async () => {
      const res = await request(app).get('/api/v1/projects?status=under_construction');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((p: any) => p._id === createdProjectId)).toBe(true);
    });

    it('should list projects belonging to builder via /my-projects (200)', async () => {
      const res = await request(app)
        .get('/api/v1/projects/my-projects')
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((p: any) => p._id === createdProjectId)).toBe(true);
    });
  });

  // =========================================================================
  // 6. CONSTRUCTION PHASE UPDATE & STATUS TRANSITION
  // =========================================================================
  describe('6. Construction Phase Update & Status Transition', () => {
    it('should reject project update from non-builder (403)', async () => {
      const res = await request(app)
        .patch(`/api/v1/projects/${createdProjectId}`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ status: 'ready_to_move' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should allow builder to update project status to ready_to_move (200)', async () => {
      const res = await request(app)
        .patch(`/api/v1/projects/${createdProjectId}`)
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          status: 'ready_to_move',
          availableUnits: 25,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ready_to_move');

      // Verify in MongoDB
      const dbProject = await Project.findById(createdProjectId);
      expect(dbProject?.status).toBe('ready_to_move');
      expect(dbProject?.availableUnits).toBe(25);
    });
  });

  // =========================================================================
  // 7. ADVERSARIAL SECURITY, BOUNDARIES & VALIDATION EDGE CASES
  // =========================================================================
  describe('7. Adversarial Security, Boundaries & Validation Edge Cases', () => {
    it('should reject non-builder user from creating a commercial project (403)', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          name: 'Unauthorized Buyer Tower',
          description: 'Testing RBAC guard on project creation endpoint.',
          projectType: 'residential',
          status: 'upcoming',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject project creation referencing non-existent builder (404 or 400)', async () => {
      const fakeBuilderId = new Types.ObjectId().toString();
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          name: 'Orphaned Project Test',
          builder: fakeBuilderId,
          description: 'Testing builder foreign key integrity checks.',
          projectType: 'commercial',
          status: 'upcoming',
          address: {
            locality: 'Hitec City',
            city: 'Hyderabad',
            state: 'Telangana',
          },
        });

      expect([400, 404]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('should reject project with coordinates outside valid geographic range (400)', async () => {
      const res = await request(app)
        .post('/api/v1/projects')
        .set('Authorization', `Bearer ${builderToken}`)
        .send({
          name: 'Invalid Geographic Bounds Project',
          builder: createdBuilderId,
          description: 'Testing lat/lng range validation.',
          projectType: 'residential',
          status: 'upcoming',
          location: {
            type: 'Point',
            coordinates: [200.0, 95.0], // Out of bounds
          },
          address: {
            locality: 'Banjara Hills',
            city: 'Hyderabad',
            state: 'Telangana',
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject single project query with malformed non-ObjectId format (400 or 404)', async () => {
      const res = await request(app).get('/api/v1/projects/invalid-project-id-format-999');

      expect([400, 404]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 8. TEARDOWN & CLEANUP
  // =========================================================================
  describe('8. Teardown & Listing Deletion', () => {
    it('should reject project deletion by unauthorized buyer (403)', async () => {
      const res = await request(app)
        .delete(`/api/v1/projects/${createdProjectId}`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should allow builder to delete project (200)', async () => {
      const res = await request(app)
        .delete(`/api/v1/projects/${createdProjectId}`)
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify deletion in MongoDB
      const dbProject = await Project.findById(createdProjectId);
      expect(dbProject).toBeNull();
    });

    it('should allow builder to delete builder profile (200)', async () => {
      const res = await request(app)
        .delete(`/api/v1/builders/${createdBuilderId}`)
        .set('Authorization', `Bearer ${builderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify deletion in MongoDB
      const dbBuilder = await Builder.findById(createdBuilderId);
      expect(dbBuilder).toBeNull();
    });
  });
});
