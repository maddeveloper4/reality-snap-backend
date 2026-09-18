import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Notification } from '../../src/modules/notification/notification.model';

describe('E2E: Full Property Lifecycle & Business Workflow Suite', () => {
  const timestamp = Date.now();

  // Test User Credentials
  const sellerCredentials = {
    name: `Seller User ${timestamp}`,
    email: `seller.${timestamp}@test.realitysnap.com`,
    password: 'SecurePassword123!',
    phone: '+919876543210',
    role: 'owner' as const,
  };

  const buyerCredentials = {
    name: `Buyer User ${timestamp}`,
    email: `buyer.${timestamp}@test.realitysnap.com`,
    password: 'BuyerSecure123!',
    phone: '+919123456780',
    role: 'buyer' as const,
  };

  let sellerToken: string;
  let sellerRefreshToken: string;
  let sellerId: string;

  let buyerToken: string;
  let buyerId: string;

  let createdPropertyId: string;
  let propertySlug: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.clearDatabase();
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // 1. REGISTRATION TESTS (Positive & Negative)
  // =========================================================================
  describe('1. Registration Workflow', () => {
    it('should reject registration with invalid email format (400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Invalid Email User',
          email: 'not-an-email',
          password: 'Password123!',
          role: 'owner',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors || res.body.message).toBeDefined();
    });

    it('should reject registration with password shorter than 6 characters (400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Short Pass User',
          email: `shortpass.${timestamp}@test.com`,
          password: '123',
          role: 'owner',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject registration when required fields are missing (400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: `missing.${timestamp}@test.com`,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully register a Seller (owner role) and never expose password hash (201)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(sellerCredentials);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('User registered successfully');
      expect(res.body.data).toHaveProperty('user');
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');

      const { user, accessToken, refreshToken } = res.body.data;
      expect(user._id).toBeDefined();
      expect(user.name).toBe(sellerCredentials.name);
      expect(user.email).toBe(sellerCredentials.email);
      expect(user.role).toBe('owner');
      expect(user.password).toBeUndefined();
      expect(user.passwordHash).toBeUndefined();

      sellerId = user._id;
      sellerToken = accessToken;
      sellerRefreshToken = refreshToken;

      // Database verification
      const dbUser = await User.findById(sellerId);
      expect(dbUser).not.toBeNull();
      expect(dbUser?.email).toBe(sellerCredentials.email);
      expect(dbUser?.role).toBe('owner');
    });

    it('should reject duplicate email registration (409 or 400)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(sellerCredentials);

      expect([400, 409]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('should successfully register a Buyer (buyer role) (201)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(buyerCredentials);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('buyer');

      buyerId = res.body.data.user._id;
      buyerToken = res.body.data.accessToken;

      const dbBuyer = await User.findById(buyerId);
      expect(dbBuyer).not.toBeNull();
      expect(dbBuyer?.email).toBe(buyerCredentials.email);
    });
  });

  // =========================================================================
  // 2. AUTHENTICATION TESTS (Login, Token Capture & Security)
  // =========================================================================
  describe('2. Authentication & Token Verification', () => {
    it('should reject login with wrong password (401)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: sellerCredentials.email,
          password: 'IncorrectPassword999!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject login with non-existent email (401)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: `ghost.${timestamp}@nonexistent.com`,
          password: 'SomePassword123!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should successfully authenticate seller and return valid access & refresh tokens (200)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: sellerCredentials.email,
          password: sellerCredentials.password,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
      expect(res.body.data.user.email).toBe(sellerCredentials.email);

      // Re-capture fresh access token
      sellerToken = res.body.data.accessToken;
    });

    it('should reject protected endpoint access when Authorization header is missing (401)', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject protected endpoint access with malformed / invalid token (401)', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer this.is.an.invalid.token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 3. USER PROFILE VERIFICATION
  // =========================================================================
  describe('3. User / Profile Verification', () => {
    it('should return authenticated user profile matching registered seller identity (200)', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('user');

      const profile = res.body.data.user;
      const profileId = profile.id || profile._id;
      expect(profileId.toString()).toBe(sellerId.toString());
      expect(profile.email).toBe(sellerCredentials.email);
      expect(profile.role).toBe('owner');
    });

    it('should return authenticated user profile matching buyer identity (200)', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const profile = res.body.data.user;
      const profileId = profile.id || profile._id;
      expect(profileId.toString()).toBe(buyerId.toString());
      expect(profile.email).toBe(buyerCredentials.email);
      expect(profile.role).toBe('buyer');
    });
  });

  // =========================================================================
  // 4. PROPERTY CREATION & ACQUISITION
  // =========================================================================
  describe('4. Property Creation / Acquisition Workflow', () => {
    const validPropertyPayload = {
      title: `Grand Horizon Luxury Penthouse ${timestamp}`,
      description: 'Exclusive luxury high-rise penthouse with private rooftop infinity pool and panoramic city views.',
      price: 28500000,
      listingType: 'sale',
      propertyType: 'penthouse',
      address: {
        locality: 'Banjara Hills',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500034',
        country: 'India',
      },
      location: {
        type: 'Point',
        coordinates: [78.4482, 17.4156],
      },
      features: {
        bedrooms: 4,
        bathrooms: 5,
        balconies: 3,
        areaSqFt: 4500,
        furnishing: 'fully-furnished',
        parking: 3,
        floorNumber: 24,
        totalFloors: 25,
        possessionStatus: 'ready_to_move',
      },
      amenities: ['Infinity Pool', 'Private Elevator', 'Gym', 'Concierge', 'Valet Parking'],
    };

    it('should reject property creation without authentication (401)', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .send(validPropertyPayload);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject property creation with invalid / missing payload fields (400)', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: 'Too Short',
          price: -500,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully create property listing under seller ownership (201)', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send(validPropertyPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('Property listing created successfully');
      expect(res.body.data).toHaveProperty('_id');
      expect(res.body.data).toHaveProperty('slug');

      const created = res.body.data;
      createdPropertyId = created._id;
      propertySlug = created.slug;

      expect(created.title).toBe(validPropertyPayload.title);
      expect(created.price).toBe(validPropertyPayload.price);
      expect(created.listingType).toBe('sale');
      expect(created.propertyType).toBe('penthouse');
      expect(created.status).toBe('available');
      expect(created.owner.toString()).toBe(sellerId.toString());

      // Direct Database Integrity Verification
      const dbProp = await Property.findById(createdPropertyId);
      expect(dbProp).not.toBeNull();
      expect(dbProp?._id.toString()).toBe(createdPropertyId);
      expect(dbProp?.owner.toString()).toBe(sellerId.toString());
      expect(dbProp?.status).toBe('available');
      expect(dbProp?.features.areaSqFt).toBe(4500);
      expect(dbProp?.address.locality).toBe('Banjara Hills');
    });

    it('should enforce listing quota on free tier (max 2 active listings allowed)', async () => {
      // Create 2nd listing (allowed on free tier: limit is 2)
      const secondPropRes = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          ...validPropertyPayload,
          title: `Second Villa In Jubilee Hills ${timestamp}`,
          propertyType: 'villa',
          price: 35000000,
        });

      expect(secondPropRes.status).toBe(201);
      const secondPropId = secondPropRes.body.data._id;

      // Create 3rd listing (should exceed free limit of 2)
      const thirdPropRes = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          ...validPropertyPayload,
          title: `Third Property Exceeding Limit ${timestamp}`,
          price: 15000000,
        });

      expect(thirdPropRes.status).toBe(403);
      expect(thirdPropRes.body.success).toBe(false);
      expect(thirdPropRes.body.message).toMatch(/quota exceeded/i);

      // Clean up the 2nd listing so seller has room for testing
      await Property.findByIdAndDelete(secondPropId);
    });
  });

  // =========================================================================
  // 5. PROPERTY RETRIEVAL BY ID
  // =========================================================================
  describe('5. Property Detail Retrieval', () => {
    it('should return 400 or 404 for invalid ObjectId format', async () => {
      const res = await request(app).get('/api/v1/properties/invalid-non-object-id-123');
      expect([400, 404]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('should return 404 for non-existent property ID', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app).get(`/api/v1/properties/${nonExistentId}`);
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should retrieve property by ID with populated owner details (200)', async () => {
      const res = await request(app).get(`/api/v1/properties/${createdPropertyId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();

      const prop = res.body.data;
      expect(prop._id).toBe(createdPropertyId);
      expect(prop.title).toContain('Grand Horizon Luxury Penthouse');
      expect(prop.price).toBe(28500000);
      expect(prop.status).toBe('available');

      // Populated owner object verification
      expect(prop.owner).toBeDefined();
      expect(prop.owner).toHaveProperty('name', sellerCredentials.name);
      expect(prop.owner).toHaveProperty('email', sellerCredentials.email);
    });
  });

  // =========================================================================
  // 6. PROPERTY LISTING & SEARCH
  // =========================================================================
  describe('6. Property Catalogue, Search & Pagination', () => {
    it('should list properties for unauthenticated guest and return isSaved: false (200)', async () => {
      const res = await request(app).get('/api/v1/properties');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body).toHaveProperty('meta');
      expect(res.body.meta).toHaveProperty('page');
      expect(res.body.meta).toHaveProperty('limit');
      expect(res.body.meta).toHaveProperty('total');
      expect(res.body.meta).toHaveProperty('totalPages');

      // Check guest view isSaved flag
      const target = res.body.data.find((p: any) => p._id === createdPropertyId);
      expect(target).toBeDefined();
      expect(target.isSaved).toBe(false);
    });

    it('should filter properties by locality and propertyType (200)', async () => {
      const res = await request(app).get(
        '/api/v1/properties?locality=Banjara%20Hills&propertyType=penthouse'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.some((p: any) => p._id === createdPropertyId)).toBe(true);
    });

    it('should filter properties by minPrice and maxPrice range (200)', async () => {
      const res = await request(app).get(
        '/api/v1/properties?minPrice=25000000&maxPrice=30000000'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.some((p: any) => p._id === createdPropertyId)).toBe(true);
    });

    it('should list properties in seller my-listings endpoint (200)', async () => {
      const res = await request(app)
        .get('/api/v1/properties/my-listings')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      const myProp = res.body.data.find((p: any) => p._id === createdPropertyId);
      expect(myProp).toBeDefined();
      expect(typeof myProp.views).toBe('number');
      expect(typeof myProp.leads).toBe('number');
      expect(typeof myProp.leadsCount).toBe('number');
    });

    // =========================================================================
    // STEPPED FORM DRAFT WORKFLOW & USER-SCOPED ISOLATION TESTS
    // =========================================================================
    let draftPropertyId: string;

    it('should allow seller to save partial stepped form as a draft (201)', async () => {
      const draftRes = await request(app)
        .post('/api/v1/properties/draft')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: `Draft Stepped Villa ${timestamp}`,
          propertyType: 'villa',
          listingType: 'sale',
        });

      expect(draftRes.status).toBe(201);
      expect(draftRes.body.success).toBe(true);
      expect(draftRes.body.data.status).toBe('draft');
      expect(draftRes.body.data.title).toContain('Draft Stepped Villa');
      draftPropertyId = draftRes.body.data._id;
    });

    it('should allow seller to update existing draft on step 2 via PUT /draft/:id (201)', async () => {
      const updateDraftRes = await request(app)
        .put(`/api/v1/properties/draft/${draftPropertyId}`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          description: 'Step 2: Adding detailed description and features for draft property',
          address: {
            locality: 'Gachibowli',
            city: 'Hyderabad',
            state: 'Telangana',
          },
          features: {
            areaSqFt: 2800,
            bedrooms: 3,
            bathrooms: 3,
          },
        });

      expect(updateDraftRes.status).toBe(201);
      expect(updateDraftRes.body.success).toBe(true);
      expect(updateDraftRes.body.data.status).toBe('draft');
      expect(updateDraftRes.body.data.address.city).toBe('Hyderabad');
    });

    it('should include the draft in seller my-listings endpoint with status draft (200)', async () => {
      const myListingsRes = await request(app)
        .get('/api/v1/properties/my-listings')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(myListingsRes.status).toBe(200);
      expect(myListingsRes.body.success).toBe(true);
      const draftProp = myListingsRes.body.data.find((p: any) => p._id === draftPropertyId);
      expect(draftProp).toBeDefined();
      expect(draftProp.status).toBe('draft');
    });

    it('should strictly isolate the draft from public property catalog search (200)', async () => {
      const publicRes = await request(app).get('/api/v1/properties');

      expect(publicRes.status).toBe(200);
      expect(publicRes.body.data.some((p: any) => p._id === draftPropertyId)).toBe(false);

      // Even with status=all, public search should NOT leak drafts
      const allStatusRes = await request(app).get('/api/v1/properties?status=all');
      expect(allStatusRes.status).toBe(200);
      expect(allStatusRes.body.data.some((p: any) => p._id === draftPropertyId)).toBe(false);
    });

    it('should prevent buyer from viewing draft directly by ID (404)', async () => {
      const buyerRes = await request(app)
        .get(`/api/v1/properties/${draftPropertyId}`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(buyerRes.status).toBe(404);
      expect(buyerRes.body.success).toBe(false);
    });

    it('should allow seller to publish draft when all required fields are provided (200)', async () => {
      const publishRes = await request(app)
        .post(`/api/v1/properties/${draftPropertyId}/publish`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          price: 18500000,
          media: [
            {
              url: 'https://reality-snap.s3.ap-south-1.amazonaws.com/properties/villa.jpg',
              order: 0,
            },
          ],
        });

      expect(publishRes.status).toBe(200);
      expect(publishRes.body.success).toBe(true);
      expect(publishRes.body.data.status).toBe('available');
      expect(publishRes.body.data.expiresAt).toBeDefined();

      // Now it appears in public catalog
      const publicAfterPublishRes = await request(app).get('/api/v1/properties');
      expect(publicAfterPublishRes.body.data.some((p: any) => p._id === draftPropertyId)).toBe(true);
    });

    it('should allow buyer to save property to their wishlist (200)', async () => {
      const saveRes = await request(app)
        .post(`/api/v1/users/save-property/${createdPropertyId}`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(saveRes.status).toBe(200);
      expect(saveRes.body.success).toBe(true);
      expect(saveRes.body.data.isSaved).toBe(true);

      // Verify buyer view shows isSaved: true
      const buyerListRes = await request(app)
        .get('/api/v1/properties')
        .set('Authorization', `Bearer ${buyerToken}`);

      const buyerProp = buyerListRes.body.data.find((p: any) => p._id === createdPropertyId);
      expect(buyerProp).toBeDefined();
      expect(buyerProp.isSaved).toBe(true);
    });
  });

  // =========================================================================
  // 7. PROPERTY UPDATE & AUTHORIZATION BOUNDARIES
  // =========================================================================
  describe('7. Property Update & Authorization Boundaries', () => {
    const updatedData = {
      price: 29900000,
      title: `Grand Horizon Luxury Penthouse - Fully Furnished ${timestamp}`,
      features: {
        bedrooms: 4,
        bathrooms: 5,
        areaSqFt: 4650,
      },
    };

    it('should reject update if caller is NOT the property owner (403)', async () => {
      const res = await request(app)
        .put(`/api/v1/properties/${createdPropertyId}`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send(updatedData);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });

    it('should reject update without authorization token (401)', async () => {
      const res = await request(app)
        .put(`/api/v1/properties/${createdPropertyId}`)
        .send(updatedData);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should allow owner to successfully update property fields (200)', async () => {
      const res = await request(app)
        .put(`/api/v1/properties/${createdPropertyId}`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send(updatedData);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('updated successfully');
      expect(res.body.data.price).toBe(29900000);
      expect(res.body.data.title).toBe(updatedData.title);

      // Verify persistence via GET
      const getRes = await request(app).get(`/api/v1/properties/${createdPropertyId}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.price).toBe(29900000);
      expect(getRes.body.data.title).toBe(updatedData.title);

      // Verify persistence directly in MongoDB
      const dbProp = await Property.findById(createdPropertyId);
      expect(dbProp?.price).toBe(29900000);
    });
  });

  // =========================================================================
  // 8. PROPERTY SALE WORKFLOW (Status Transition to Sold)
  // =========================================================================
  describe('8. Property Sale Workflow (Status Transition to Sold)', () => {
    it('should reject sale / status update from unauthorized user (403)', async () => {
      const res = await request(app)
        .put(`/api/v1/properties/${createdPropertyId}/status`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ status: 'sold' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });

    it('should reject invalid status value (400)', async () => {
      const res = await request(app)
        .put(`/api/v1/properties/${createdPropertyId}/status`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ status: 'disposed_off' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should successfully execute property sale and update status to sold (200)', async () => {
      const res = await request(app)
        .put(`/api/v1/properties/${createdPropertyId}/status`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ status: 'sold' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('sold');

      // Verify database integrity directly in MongoDB
      const dbProp = await Property.findById(createdPropertyId);
      expect(dbProp).not.toBeNull();
      expect(dbProp?.status).toBe('sold');
    });

    it('should trigger notification to buyer who had saved the listing', async () => {
      // Allow async notification fire-and-forget promise to resolve
      await new Promise((resolve) => setTimeout(resolve, 500));

      const notifications = await Notification.find({ user: new Types.ObjectId(buyerId) });
      expect(notifications.length).toBeGreaterThanOrEqual(1);
      const saleNotice = notifications.find((n) => n.message.includes('sold'));
      expect(saleNotice).toBeDefined();
      expect(saleNotice?.title).toContain('Saved Property Status Update');
    });
  });

  // =========================================================================
  // 9. FINAL PROPERTY STATE VERIFICATION
  // =========================================================================
  describe('9. Final Property State Verification', () => {
    it('should verify property is marked sold when retrieved by ID (200)', async () => {
      const res = await request(app).get(`/api/v1/properties/${createdPropertyId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('sold');
      expect(res.body.data.owner._id.toString()).toBe(sellerId.toString());
    });

    it('should appear in GET /api/v1/properties?status=sold filter query (200)', async () => {
      const res = await request(app).get('/api/v1/properties?status=sold');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.some((p: any) => p._id === createdPropertyId && p.status === 'sold')).toBe(true);
    });

    it('should appear in dedicated convenience route GET /api/v1/properties/sold (200)', async () => {
      const res = await request(app).get('/api/v1/properties/sold');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.some((p: any) => p._id === createdPropertyId && p.status === 'sold')).toBe(true);
    });

    it('should NOT appear in default available listings query (200)', async () => {
      const res = await request(app).get('/api/v1/properties?status=available');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.some((p: any) => p._id === createdPropertyId)).toBe(false);
    });

    it('should free up listing quota after property is marked sold', async () => {
      // Seller can now create another property because sold listings do not count against active quota
      const newPropRes = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: `Post-Sale Re-allocated Property Listing ${timestamp}`,
          description: 'A new listing created after previous property was marked as sold.',
          price: 18000000,
          listingType: 'sale',
          propertyType: 'villa',
          address: {
            locality: 'Gachibowli',
            city: 'Hyderabad',
            state: 'Telangana',
            pincode: '500032',
            country: 'India',
          },
          features: {
            bedrooms: 3,
            bathrooms: 3,
            areaSqFt: 2800,
            furnishing: 'semi-furnished',
          },
        });

      expect(newPropRes.status).toBe(201);
      expect(newPropRes.body.success).toBe(true);

      // Clean up the newly created quota test property
      await Property.findByIdAndDelete(newPropRes.body.data._id);
    });
  });

  // =========================================================================
  // 10. TEARDOWN & DELETION AUTHORIZATION
  // =========================================================================
  describe('10. Teardown & Listing Deletion', () => {
    it('should reject deletion attempt by non-owner buyer (403)', async () => {
      const res = await request(app)
        .delete(`/api/v1/properties/${createdPropertyId}`)
        .set('Authorization', `Bearer ${buyerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });

    it('should successfully delete property listing by owner (200)', async () => {
      const res = await request(app)
        .delete(`/api/v1/properties/${createdPropertyId}`)
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('deleted successfully');

      // Database verification
      const dbProp = await Property.findById(createdPropertyId);
      expect(dbProp).toBeNull();
    });
  });

  // =========================================================================
  // 11. ADVERSARIAL SECURITY, BOUNDARY & VALIDATION EDGE CASES
  // =========================================================================
  describe('11. Adversarial Security, Boundary & Validation Edge Cases', () => {
    it('should reject property creation with negative price (400)', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: 'Negative Price Boundary Villa',
          description: 'Testing price validation with negative integer.',
          price: -50000,
          listingType: 'sale',
          propertyType: 'villa',
          address: {
            locality: 'Banjara Hills',
            city: 'Hyderabad',
            state: 'Telangana',
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject property creation with zero price (400)', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: 'Zero Price Boundary Apartment',
          description: 'Testing price validation with zero value.',
          price: 0,
          listingType: 'sale',
          propertyType: 'apartment',
          address: {
            locality: 'Jubilee Hills',
            city: 'Hyderabad',
            state: 'Telangana',
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject property creation with malformed polygon (less than 4 vertices) (400)', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          title: 'Malformed Polygon Plot',
          description: 'Testing polygon validation with only 2 coordinates.',
          price: 2500000,
          listingType: 'sale',
          propertyType: 'plot',
          address: {
            locality: 'Kukatpally',
            city: 'Hyderabad',
            state: 'Telangana',
          },
          parcelPolygon: {
            type: 'Polygon',
            coordinates: [
              [
                [78.4, 17.4],
                [78.5, 17.5],
              ],
            ],
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject fetching single property with malformed non-ObjectId parameter (400)', async () => {
      const res = await request(app).get('/api/v1/properties/malformed-not-an-objectid-12345');

      expect([400, 404]).toContain(res.status);
      expect(res.body.success).toBe(false);
    });

    it('should gracefully handle conflicting search price boundaries (minPrice > maxPrice)', async () => {
      const res = await request(app).get('/api/v1/properties?minPrice=50000000&maxPrice=10000000');

      expect([200, 400]).toContain(res.status);
      if (res.status === 200) {
        const results = Array.isArray(res.body.data) ? res.body.data : res.body.data.properties;
        expect(results).toHaveLength(0);
      }
    });

    it('should handle pagination boundary values gracefully without server crash', async () => {
      const res = await request(app).get('/api/v1/properties?page=-1&limit=0');

      expect([200, 400]).toContain(res.status);
    });
  });
});

