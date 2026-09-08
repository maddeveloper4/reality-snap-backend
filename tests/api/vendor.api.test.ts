import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { KYCSubmission } from '../../src/modules/user/kyc.model';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { Types } from 'mongoose';

describe('API: Vendor Endpoints Supertest with Real MongoDB Container', () => {
  let vendorToken: string;
  let buyerToken: string;
  let adminToken: string;
  let vendorId: string;
  let slotId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();
    await TestMongoContainer.clearDatabase();

    // Register Vendor User
    const vendorReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Vendor John',
      email: 'vendor.test@example.com',
      password: 'Password123!',
      role: 'vendor',
    });
    vendorToken = vendorReg.body.data.accessToken;
    const vendorUserId = vendorReg.body.data.user._id || vendorReg.body.data.user.id;

    // Approve KYC for vendor
    await KYCSubmission.create({
      user: new Types.ObjectId(vendorUserId),
      docType: 'aadhaar',
      docNumberMasked: 'XXXXXXXX9012',
      frontImageUrl: 'https://example.com/kyc.pdf',
      status: 'approved',
    });

    // Register Buyer User
    const buyerReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Buyer User',
      email: 'buyer.vendor.test@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerReg.body.data.accessToken;

    // Register Admin User
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Vendor Admin',
      email: 'admin.vendor.test@example.com',
      password: 'Password123!',
      role: 'agent',
    });
    const adminUserId = adminReg.body.data.user._id || adminReg.body.data.user.id;
    await User.findByIdAndUpdate(adminUserId, { role: 'admin' });

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin.vendor.test@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('POST /api/v1/vendors', () => {
    it('should create vendor profile for authenticated vendor role with approved KYC', async () => {
      const res = await request(app)
        .post('/api/v1/vendors')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'Supreme Interiors & Modular Kitchens',
          category: 'interior_design',
          phone: '+919876543210',
          email: 'contact@supremeinteriors.com',
          city: 'Hyderabad',
          description: 'Custom home interiors and turnkey execution.',
          completedProjects: 45,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Supreme Interiors & Modular Kitchens');
      expect(res.body.data.category).toBe('interior_design');
      expect(res.body.data.completedProjects).toBe(45);
      vendorId = res.body.data._id;
    });

    it('should forbid buyer from creating vendor listing', async () => {
      const res = await request(app)
        .post('/api/v1/vendors')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          name: 'Unauthorized Vendor',
          category: 'cleaning',
          phone: '+919876543211',
          email: 'unauth@vendor.com',
          city: 'Hyderabad',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/v1/vendors & categories', () => {
    it('should return vendor categories list', async () => {
      const res = await request(app).get('/api/v1/vendors/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should list vendors with category filter and include completedProjects', async () => {
      const res = await request(app).get('/api/v1/vendors?category=interior_design&city=Hyderabad');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].completedProjects).toBeDefined();
      expect(typeof res.body.data[0].completedProjects).toBe('number');
    });

    it('should get vendor by ID with completedProjects', async () => {
      const res = await request(app).get(`/api/v1/vendors/${vendorId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(vendorId);
      expect(res.body.data.completedProjects).toBe(45);
    });
  });

  describe('PATCH /api/v1/vendors/:id', () => {
    it('should update vendor listing', async () => {
      const res = await request(app)
        .patch(`/api/v1/vendors/${vendorId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          description: 'Updated description for supreme interiors.',
          yearsInOperation: 10,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.yearsInOperation).toBe(10);
    });
  });

  describe('Vendor Consultation Slots Management', () => {
    it('should add booking slots to vendor profile', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/slots`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          slots: [
            {
              date: '2026-10-15',
              timeSlot: '02:00 PM - 03:00 PM',
            },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slots.length).toBeGreaterThanOrEqual(1);
      slotId = res.body.data.slots[0]._id;
    });

    it('should allow user to book an available consultation slot', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/book-slot`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          slotId,
          clientName: 'Client Buyer',
          clientPhone: '+919988776655',
          clientEmail: 'buyer.vendor.test@example.com',
          userNotes: 'Need interior design consultation for 3BHK.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.bookedSlot.status).toBe('booked');
    });
  });

  describe('POST /api/v1/vendors/:id/quote', () => {
    it('should submit quote inquiry creating a lead', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/quote`)
        .send({
          name: 'Quote Inquirer',
          email: 'quote@example.com',
          phone: '+919876543200',
          message: 'Please send modular kitchen estimate.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });
  });

  describe('POST /api/v1/vendors/login & /logout', () => {
    it('should successfully log in a vendor user via the vendor login alias', async () => {
      const res = await request(app)
        .post('/api/v1/vendors/login')
        .send({
          email: 'vendor.test@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.email).toBe('vendor.test@example.com');
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('should reject login with invalid credentials on vendor login endpoint', async () => {
      const res = await request(app)
        .post('/api/v1/vendors/login')
        .send({
          email: 'vendor.test@example.com',
          password: 'WrongPassword!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should log out a vendor via the vendor logout alias', async () => {
      const res = await request(app)
        .post('/api/v1/vendors/logout')
        .set('Authorization', `Bearer ${vendorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Vendor logout successful');
    });
  });
});
