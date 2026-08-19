import request from 'supertest';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Auction EMD Escrow & Bidder Registration Endpoints', () => {
  let ownerToken: string;
  let bidderToken: string;
  let auctionId: string;
  let registrationId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register owner
    const ownerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Bank Auction Officer',
      email: 'bankofficer@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    ownerToken = ownerRes.body.data.accessToken;

    // 2. Create property
    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Foreclosed Luxury Villa in Jubilee Hills',
        description: 'Bank auction under SARFAESI Act, clear titles.',
        price: 35000000,
        propertyType: 'villa',
        listingType: 'sale',
        address: {
          line1: 'Road No 36, Jubilee Hills',
          locality: 'Jubilee Hills',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500033',
        },
        location: {
          type: 'Point',
          coordinates: [78.401, 17.432],
        },
        features: {
          bedrooms: 4,
          bathrooms: 4,
          areaSqFt: 4500,
        },
      });
    const propertyId = propRes.body.data._id;

    // 3. Create auction
    const startTime = new Date(Date.now() - 3600000).toISOString();
    const endTime = new Date(Date.now() + 86400000).toISOString();

    const auctionRes = await request(app)
      .post('/api/v1/auctions')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        property: propertyId,
        title: 'DRT Foreclosure Live E-Auction',
        startingBid: 30000000,
        reservePrice: 35000000,
        minBidIncrement: 500000,
        startTime,
        endTime,
      });
    auctionId = auctionRes.body.data._id;

    // 4. Register bidder
    const bidderRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Verified Bidder',
      email: 'verifiedbidder@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    bidderToken = bidderRes.body.data.accessToken;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  describe('EMD Escrow & Verification Flow', () => {
    it('should lock EMD deposit and verify bidder eligibility', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${auctionId}/emd/lock`)
        .set('Authorization', `Bearer ${bidderToken}`)
        .send({
          depositAmount: 3000000,
          depositTransactionId: 'TXN_EMD_LOCK_101',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.depositPaid).toBe(true);
      expect(res.body.data.status).toBe('approved');
      expect(res.body.data.escrowStatus).toBe('held');

      registrationId = res.body.data._id;
    });

    it('should retrieve my registration status & approved bidder badge', async () => {
      const res = await request(app)
        .get(`/api/v1/auctions/${auctionId}/my-registration`)
        .set('Authorization', `Bearer ${bidderToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isRegistered).toBe(true);
      expect(res.body.data.isApprovedBidder).toBe(true);
      expect(res.body.data.registration.escrowStatus).toBe('held');
    });

    it('should allow auction owner to view all registered bidders', async () => {
      const res = await request(app)
        .get(`/api/v1/auctions/${auctionId}/registrations`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalRegistrations).toBe(1);
    });

    it('should allow auction owner to settle escrow refund for non-winning bidder', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${auctionId}/emd/settle/${registrationId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          decision: 'refund',
          refundTransactionId: 'REFUND_TXN_888',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.escrowStatus).toBe('refunded');
      expect(res.body.data.refundTransactionId).toBe('REFUND_TXN_888');
    });
  });
});
