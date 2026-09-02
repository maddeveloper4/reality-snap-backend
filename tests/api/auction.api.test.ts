import request from 'supertest';
import app from '../../src/app';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { TestMongoContainer } from '../helpers/mongoContainer';

describe('API: Auction Endpoints Supertest with Real MongoDB Container', () => {
  let ownerToken: string;
  let ownerUserId: string;
  let bidderToken: string;
  let bidderUserId: string;
  let propertyId: string;
  let auctionId: string;
  let depositTxId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Create Owner User
    const ownerReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Auction Property Owner',
      email: 'owner.auction@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    ownerToken = ownerReg.body.data.accessToken || ownerReg.body.data.tokens?.accessToken;
    ownerUserId = ownerReg.body.data.user._id;

    // 2. Create Bidder User
    const bidderReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Auction Bidder',
      email: 'bidder.auction@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    bidderToken = bidderReg.body.data.accessToken || bidderReg.body.data.tokens?.accessToken;
    bidderUserId = bidderReg.body.data.user._id;


    // 3. Create Seed Property
    const property = await Property.create({
      title: 'Luxury Villa for Live Auction Event',
      slug: 'luxury-villa-live-auction-event',
      description: 'Auction prime property in Jubilee Hills',
      price: 25000000,
      listingType: 'sale',
      propertyType: 'villa',
      status: 'available',
      owner: ownerUserId,
      location: {
        type: 'Point',
        coordinates: [78.4012, 17.4325],
      },
      address: { locality: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana', country: 'India' },
      features: { bedrooms: 4, bathrooms: 4, areaSqFt: 3500 },
      media: [{ url: 'https://example.com/auction-villa.jpg', order: 1 }],
    });
    propertyId = property._id.toString();

    // 4. Create successful Deposit Transaction for Bidder
    const depositTx = await Transaction.create({
      user: bidderUserId,
      amount: 500000,
      currency: 'INR',
      razorpayOrderId: 'order_auction_deposit_123',
      razorpayPaymentId: 'pay_auction_deposit_456',
      status: 'success',
      purpose: 'listing_upgrade',
    });
    depositTxId = depositTx._id.toString();
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('POST /api/v1/auctions - create auction listing and verify property transitions to in-auction', async () => {
    const response = await request(app)
      .post('/api/v1/auctions')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        property: propertyId,
        title: 'Grand Villa Live Auction Event',
        startingBid: 20000000,
        minBidIncrement: 500000,
        status: 'active',
        startTime: new Date(Date.now() - 3600000).toISOString(),
        endTime: new Date(Date.now() + 86400000).toISOString(),
      });

    expect(response.status).toBe(201);
    expect(response.body.data.title).toBe('Grand Villa Live Auction Event');
    auctionId = response.body.data._id;

    // Verify property status changed to in-auction
    const propRes = await request(app).get(`/api/v1/properties/${propertyId}`);
    expect(propRes.status).toBe(200);
    expect(propRes.body.data.status).toBe('in-auction');
  });

  it('GET /api/v1/auctions/my-auctions - owner can fetch their auctions', async () => {
    const response = await request(app)
      .get('/api/v1/auctions/my-auctions')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.some((a: any) => a._id === auctionId)).toBe(true);
  });

  it('POST /api/v1/auctions/:id/documents - attach verified document to auction', async () => {
    const response = await request(app)
      .post(`/api/v1/auctions/${auctionId}/documents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Official Auction Notice & Guidelines',
        url: 'https://example.com/auction-notice.pdf',
        category: 'auction_notice',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe('Official Auction Notice & Guidelines');
    expect(response.body.data.category).toBe('auction_notice');
  });

  it('GET /api/v1/auctions/:id/brochure - download dynamically generated PDF brochure', async () => {
    const response = await request(app).get(`/api/v1/auctions/${auctionId}/brochure`);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('application/pdf');
    expect(response.headers['content-disposition']).toContain('auction_brochure.pdf');
    expect(response.body.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/auctions/:id/register - should reject fake deposit ID with 400', async () => {
    const response = await request(app)
      .post(`/api/v1/auctions/${auctionId}/register`)
      .set('Authorization', `Bearer ${bidderToken}`)
      .send({ depositTransactionId: '507f1f77bcf86cd799439099' });

    expect(response.status).toBe(400);
  });

  it('POST /api/v1/auctions/:id/register - should approve registration with valid deposit transaction', async () => {
    const response = await request(app)
      .post(`/api/v1/auctions/${auctionId}/register`)
      .set('Authorization', `Bearer ${bidderToken}`)
      .send({ depositTransactionId: depositTxId });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('approved');
    expect(response.body.data.depositPaid).toBe(true);
  });

  it('POST /api/v1/auctions/:id/bid - registered bidder can place bid', async () => {
    const response = await request(app)
      .post(`/api/v1/auctions/${auctionId}/bid`)
      .set('Authorization', `Bearer ${bidderToken}`)
      .send({ bidAmount: 20500000 });

    expect(response.status).toBe(200);
    expect(response.body.data.currentHighestBid).toBe(20500000);
  });

  it('GET /api/v1/auctions - list auctions', async () => {
    const response = await request(app).get('/api/v1/auctions');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/auctions/:id - get auction details', async () => {
    const response = await request(app).get(`/api/v1/auctions/${auctionId}`);
    expect(response.status).toBe(200);
    expect(response.body.data.currentHighestBid).toBe(20500000);
  });

  it('PATCH /api/v1/auctions/:id/complete - unauthorized user cannot complete auction', async () => {
    const response = await request(app)
      .patch(`/api/v1/auctions/${auctionId}/complete`)
      .set('Authorization', `Bearer ${bidderToken}`);

    expect(response.status).toBe(403);
  });

  it('PATCH /api/v1/auctions/:id/complete - owner can complete auction and declare winner', async () => {
    const response = await request(app)
      .patch(`/api/v1/auctions/${auctionId}/complete`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('completed');
    expect(response.body.data.winnerId).toBe(bidderUserId);
    expect(response.body.data.winningBidAmount).toBe(20500000);
    expect(response.body.data.completedAt).toBeDefined();
  });

  it("GET /api/v1/auctions/won - winning bidder can fetch their won auctions", async () => {
    const response = await request(app)
      .get('/api/v1/auctions/won')
      .set('Authorization', `Bearer ${bidderToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBe(1);

    const wonItem = response.body.data[0];
    expect(wonItem.auctionId).toBe(auctionId);
    expect(wonItem.property).toBeDefined();
    expect(wonItem.property.title).toBe('Luxury Villa for Live Auction Event');
    expect(wonItem.property.image).toBe('https://example.com/auction-villa.jpg');
    expect(wonItem.property.location).toBe('Jubilee Hills, Hyderabad, Telangana');
    expect(wonItem.winningBid).toBe(20500000);
    expect(wonItem.completedAt).toBeDefined();
    expect(wonItem.nextSteps).toBe('Awaiting contract generation');

    expect(response.body.pagination).toBeDefined();
    expect(response.body.pagination.total).toBe(1);
    expect(response.body.pagination.page).toBe(1);
  });

  it("GET /api/v1/auctions/won - non-winner gets empty list", async () => {
    const response = await request(app)
      .get('/api/v1/auctions/won')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBe(0);
    expect(response.body.pagination.total).toBe(0);
  });
});

