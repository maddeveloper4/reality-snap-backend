import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { KYCSubmission } from '../../src/modules/user/kyc.model';
import { Types } from 'mongoose';

describe('API: Vendor Consultation Booking Slots Endpoints', () => {
  let vendorToken: string;
  let buyerToken: string;
  let vendorId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register vendor user
    const vendorUser = await request(app).post('/api/v1/auth/register').send({
      name: 'Studio Interior Designer',
      email: 'interiorvendor@example.com',
      password: 'Password123!',
      role: 'vendor',
    });
    vendorToken = vendorUser.body.data.accessToken;
    const vendorUserId = vendorUser.body.data.user._id;

    // Approve KYC for vendor
    await KYCSubmission.create({
      user: new Types.ObjectId(vendorUserId),
      docType: 'aadhaar',
      docNumberMasked: 'XXXXXXXX9012',
      frontImageUrl: 'https://example.com/kyc.pdf',
      status: 'approved',
    });

    // Create vendor listing
    const vendorRes = await request(app)
      .post('/api/v1/vendors')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        name: 'Studio Luxe Interiors',
        category: 'interior_design',
        city: 'Bangalore',
        phone: '+919876543211',
        email: 'interiorvendor@example.com',
        description: 'Bespoke luxury interior designs for penthouses and villas.',
      });
    vendorId = vendorRes.body.data._id;

    // 2. Register buyer user
    const buyerUser = await request(app).post('/api/v1/auth/register').send({
      name: 'Slot Booking Buyer',
      email: 'slotbuyer@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    buyerToken = buyerUser.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('Vendor Consultation Slots Lifecycle', () => {
    let slotId: string;

    it('should allow vendor owner to add available booking slots', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/slots`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          slots: [
            { date: '2026-09-15', timeSlot: '10:00 AM - 11:00 AM' },
            { date: '2026-09-15', timeSlot: '02:00 PM - 03:00 PM' },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slots).toHaveLength(2);
      expect(res.body.data.slots[0].status).toBe('available');

      slotId = res.body.data.slots[0]._id;
    });

    it('should allow public user to query vendor available slots', async () => {
      const res = await request(app).get(`/api/v1/vendors/${vendorId}/slots?date=2026-09-15`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slots).toHaveLength(2);
      expect(res.body.data.vendorName).toBe('Studio Luxe Interiors');
    });

    it('should allow buyer to book an available consultation slot', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/book-slot`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          slotId,
          clientName: 'Slot Booking Buyer',
          clientPhone: '+919876543299',
          clientEmail: 'slotbuyer@example.com',
          userNotes: 'Need 3BHK turnkey interior design consultation',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.bookedSlot.status).toBe('booked');
      expect(res.body.data.bookedSlot.clientName).toBe('Slot Booking Buyer');
    });

    it('should reject re-booking of already booked slot', async () => {
      const res = await request(app)
        .post(`/api/v1/vendors/${vendorId}/book-slot`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          slotId,
          clientName: 'Another Client',
          clientPhone: '+919876543200',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should allow vendor owner to update/reset slot status', async () => {
      const res = await request(app)
        .patch(`/api/v1/vendors/${vendorId}/slots/${slotId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          status: 'available',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slot.status).toBe('available');
    });

    it('should allow vendor owner to delete a booking slot', async () => {
      const res = await request(app)
        .delete(`/api/v1/vendors/${vendorId}/slots/${slotId}`)
        .set('Authorization', `Bearer ${vendorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Booking slot deleted successfully');
    });

    it('should return 404 when deleting a non-existent booking slot', async () => {
      const res = await request(app)
        .delete(`/api/v1/vendors/${vendorId}/slots/${slotId}`)
        .set('Authorization', `Bearer ${vendorToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
