import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Property Endpoints Supertest with Real MongoDB Container', () => {
  let token: string;
  let propertyId1: string;
  let propertyId2: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Property Owner',
      email: 'propowner@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    token = regRes.body.data.accessToken;

    const { Subscription } = await import('../../src/modules/payment/subscription.model');
    await Subscription.create({
      user: regRes.body.data.user?._id || regRes.body.data.user?.id,
      plan: 'platinum',
      billingCycle: 'yearly',
      status: 'active',
      gateway: 'razorpay',
      startDate: new Date(),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    });
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/properties - create property listings', async () => {
    const payload1 = {
      title: 'Modern 3BHK Apartment Gachibowli',
      description: 'Spacious apartment with luxury amenities and balcony view.',
      price: 12500000,
      listingType: 'sale',
      propertyType: 'apartment',
      address: {
        locality: 'Gachibowli',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500032',
      },
      location: {
        type: 'Point',
        coordinates: [78.3489, 17.4401],
      },
      features: {
        bedrooms: 3,
        bathrooms: 3,
        areaSqFt: 1850,
      },
      amenities: ['Gym', 'Swimming Pool', 'Security'],
    };

    const res1 = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send(payload1);

    expect(res1.status).toBe(201);
    propertyId1 = res1.body.data._id;

    const payload2 = {
      title: 'Luxury Villa Jubilee Hills',
      description: 'Independent 4BHK villa with private pool and garden.',
      price: 45000000,
      listingType: 'sale',
      propertyType: 'villa',
      address: {
        locality: 'Jubilee Hills',
        city: 'Hyderabad',
        state: 'Telangana',
      },
      location: {
        type: 'Point',
        coordinates: [78.4071, 17.4319],
      },
      features: {
        bedrooms: 4,
        bathrooms: 4,
        areaSqFt: 4200,
      },
    };

    const res2 = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send(payload2);

    expect(res2.status).toBe(201);
    propertyId2 = res2.body.data._id;
  });

  it('GET /api/v1/properties - list properties', async () => {
    const response = await request(app).get('/api/v1/properties');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it('GET /api/v1/properties - filter by furnishing, possessionStatus, and isVerified', async () => {
    // Create a fully-furnished, ready-to-move property
    const createRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Furnished Ready Apartment Hitec',
        description: 'Move-in ready apartment with full luxury furnishings.',
        price: 9500000,
        listingType: 'sale',
        propertyType: 'apartment',
        address: {
          locality: 'Hitec City',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        features: {
          bedrooms: 2,
          bathrooms: 2,
          areaSqFt: 1250,
          furnishing: 'fully-furnished',
          possessionStatus: 'ready_to_move',
        },
      });

    expect(createRes.status).toBe(201);
    const createdId = createRes.body.data._id;

    // Filter by furnishing
    const furnishRes = await request(app).get('/api/v1/properties?furnishing=fully-furnished');
    expect(furnishRes.status).toBe(200);
    expect(furnishRes.body.data.some((p: any) => p._id === createdId)).toBe(true);

    // Filter by possessionStatus
    const possRes = await request(app).get('/api/v1/properties?possessionStatus=ready_to_move');
    expect(possRes.status).toBe(200);
    expect(possRes.body.data.some((p: any) => p._id === createdId)).toBe(true);

    // Filter by isVerified=false vs isVerified=true
    const unverifiedRes = await request(app).get('/api/v1/properties?isVerified=false');
    expect(unverifiedRes.status).toBe(200);
    expect(unverifiedRes.body.data.some((p: any) => p._id === createdId)).toBe(true);

    const verifiedRes = await request(app).get('/api/v1/properties?isVerified=true');
    expect(verifiedRes.status).toBe(200);
    expect(verifiedRes.body.data.every((p: any) => p.isVerified === true)).toBe(true);
  });

  it('GET /api/v1/properties/compare - compare properties side-by-side', async () => {
    const response = await request(app).get(`/api/v1/properties/compare?ids=${propertyId1},${propertyId2}`);
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBe(2);
  });

  it('GET /api/v1/properties/locality-stats - locality analytics', async () => {
    const response = await request(app).get('/api/v1/properties/locality-stats?city=Hyderabad');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('GET /api/v1/properties/explore-bundle - retrieve consolidated explore bundle', async () => {
    const response = await request(app).get('/api/v1/properties/explore-bundle?city=Hyderabad');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveProperty('featuredProperties');
    expect(response.body.data).toHaveProperty('featuredProjects');
    expect(response.body.data).toHaveProperty('topBuilders');
    expect(response.body.data).toHaveProperty('liveAuctions');
    expect(response.body.data).toHaveProperty('hotLocations');
    expect(response.body.data).toHaveProperty('heroBanners');
    expect(response.body.data).toHaveProperty('stats');
    expect(response.body.data.stats).toHaveProperty('totalProperties');
    expect(response.body.data.stats).toHaveProperty('totalProjects');
    expect(response.body.data.stats).toHaveProperty('verifiedBuilders');
    expect(response.body.data.stats).toHaveProperty('activeAuctions');
  });

  it('PUT /api/v1/properties/:id/status - update listing status to sold', async () => {
    const response = await request(app)
      .put(`/api/v1/properties/${propertyId1}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'sold' });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('sold');
  });

  it('GET /api/v1/properties?status=sold - fetch sold properties via query filter', async () => {
    const response = await request(app).get('/api/v1/properties?status=sold');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    expect(response.body.data.some((p: any) => p._id === propertyId1 && p.status === 'sold')).toBe(true);
  });

  it('GET /api/v1/properties/sold - fetch sold properties via dedicated convenience route', async () => {
    const response = await request(app).get('/api/v1/properties/sold');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    expect(response.body.data.some((p: any) => p._id === propertyId1 && p.status === 'sold')).toBe(true);
  });

  it('PUT /api/v1/properties/:id/status - owner toggles status back to available', async () => {
    const response = await request(app)
      .put(`/api/v1/properties/${propertyId1}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'available' });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('available');
  });

  it('POST /api/v1/properties/:id/report - report property', async () => {
    const response = await request(app)
      .post(`/api/v1/properties/${propertyId1}/report`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Incorrect price listed' });

    expect(response.status).toBe(200);
    expect(response.body.message).toContain('reported successfully');
  });

  it('GET /api/v1/properties - returns isSaved: false for unauthenticated guests', async () => {
    const res = await request(app).get('/api/v1/properties');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data.every((p: any) => p.isSaved === false)).toBe(true);
  });

  it('POST /api/v1/users/save-property/:id - save property and check isSaved on GET /properties', async () => {
    const saveRes = await request(app)
      .post(`/api/v1/users/save-property/${propertyId1}`)
      .set('Authorization', `Bearer ${token}`);
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.data.isSaved).toBe(true);

    const listRes = await request(app)
      .get('/api/v1/properties')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);

    const savedProp = listRes.body.data.find((p: any) => p._id === propertyId1);
    const unsavedProp = listRes.body.data.find((p: any) => p._id === propertyId2);

    expect(savedProp).toBeDefined();
    expect(savedProp.isSaved).toBe(true);
    expect(unsavedProp).toBeDefined();
    expect(unsavedProp.isSaved).toBe(false);
  });

  it('GET /api/v1/properties/saved - retrieve saved properties with stats and pagination', async () => {
    const savedRes = await request(app)
      .get('/api/v1/properties/saved?page=1&limit=10&category=all&sortBy=newest')
      .set('Authorization', `Bearer ${token}`);

    expect(savedRes.status).toBe(200);
    expect(savedRes.body.data).toBeInstanceOf(Array);
    expect(savedRes.body.data.length).toBe(1);
    expect(savedRes.body.data[0]._id).toBe(propertyId1);
    expect(savedRes.body.data[0].isSaved).toBe(true);
    expect(savedRes.body.data[0].bedrooms).toBe(3);
    expect(savedRes.body.data[0].bathrooms).toBe(3);
    expect(savedRes.body.data[0].propertyType).toBe('apartment');

    expect(savedRes.body).toHaveProperty('stats');
    expect(savedRes.body.stats).toHaveProperty('total', 1);
    expect(savedRes.body.stats).toHaveProperty('buy', 1);
    expect(savedRes.body.stats).toHaveProperty('rent', 0);
    expect(savedRes.body.stats).toHaveProperty('newProjects', 0);
    expect(savedRes.body.stats).toHaveProperty('commercial', 0);

    expect(savedRes.body).toHaveProperty('meta');
    expect(savedRes.body.meta).toHaveProperty('page', 1);
    expect(savedRes.body.meta).toHaveProperty('total', 1);
  });

  it('GET /api/v1/properties/saved?category=buy - filter saved properties by buy category', async () => {
    const buyRes = await request(app)
      .get('/api/v1/properties/saved?category=buy&page=1&limit=12')
      .set('Authorization', `Bearer ${token}`);

    expect(buyRes.status).toBe(200);
    expect(buyRes.body.data).toBeInstanceOf(Array);
    expect(buyRes.body.data.length).toBe(1);
    expect(buyRes.body.data[0]._id).toBe(propertyId1);
    expect(buyRes.body.data[0].bedrooms).toBe(3);
    expect(buyRes.body.data[0].bathrooms).toBe(3);
    expect(buyRes.body.data[0].propertyType).toBe('apartment');

    // Filter by rent when no rent property is saved should return 0 items
    const rentRes = await request(app)
      .get('/api/v1/properties/saved?category=rent&page=1&limit=12')
      .set('Authorization', `Bearer ${token}`);

    expect(rentRes.status).toBe(200);
    expect(rentRes.body.data).toEqual([]);
    expect(rentRes.body.meta.total).toBe(0);
  });
});

