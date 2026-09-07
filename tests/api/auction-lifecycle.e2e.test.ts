import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Auction } from '../../src/modules/auction/auction.model';
import { AuctionRegistration } from '../../src/modules/auction/auction-registration.model';

describe('E2E: Auction, EMD Escrow & Live Bidding Lifecycle Suite', () => {
  const timestamp = Date.now();

  const ownerCredentials = {
    name: `Auction Property Owner ${timestamp}`,
    email: `auction.owner.${timestamp}@test.realitysnap.com`,
    password: 'OwnerPassword123!',
    phone: '+919876540001',
    role: 'owner' as const,
  };

  const bidder1Credentials = {
    name: `Bidder One ${timestamp}`,
    email: `bidder1.${timestamp}@test.realitysnap.com`,
    password: 'BidderPassword123!',
    phone: '+919876540002',
    role: 'buyer' as const,
  };

  const bidder2Credentials = {
    name: `Bidder Two ${timestamp}`,
    email: `bidder2.${timestamp}@test.realitysnap.com`,
    password: 'BidderPassword123!',
    phone: '+919876540003',
    role: 'buyer' as const,
  };

  let ownerToken: string;
  let ownerId: string;

  let bidder1Token: string;
  let bidder1Id: string;

  let bidder2Token: string;
  let bidder2Id: string;

  let createdPropertyId: string;
  let createdAuctionId: string;

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Register Owner
    const ownerRes = await request(app).post('/api/v1/auth/register').send(ownerCredentials);
    ownerToken = ownerRes.body.data.accessToken;
    ownerId = ownerRes.body.data.user._id;

    // 2. Register Bidder 1
    const b1Res = await request(app).post('/api/v1/auth/register').send(bidder1Credentials);
    bidder1Token = b1Res.body.data.accessToken;
    bidder1Id = b1Res.body.data.user._id;

    // 3. Register Bidder 2
    const b2Res = await request(app).post('/api/v1/auth/register').send(bidder2Credentials);
    bidder2Token = b2Res.body.data.accessToken;
    bidder2Id = b2Res.body.data.user._id;

    // 4. Create Property under Owner
    const propRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: `Auction Prime Villa Kokapet ${timestamp}`,
        description: 'Prime luxury villa scheduled for bank auction.',
        price: 7500000,
        listingType: 'sale',
        propertyType: 'villa',
        address: {
          locality: 'Kokapet',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500075',
          country: 'India',
        },
        features: {
          bedrooms: 4,
          bathrooms: 4,
          areaSqFt: 3500,
        },
      });

    createdPropertyId = propRes.body.data._id;
  }, 120000);

  afterAll(async () => {
    await TestMongoContainer.clearDatabase();
    await TestMongoContainer.disconnect();
  });

  // =========================================================================
  // 1. AUCTION CREATION & PROPERTY STATUS TRANSITION
  // =========================================================================
  describe('1. Auction Creation & Property State Transition', () => {
    const now = Date.now();
    const auctionPayload = {
      title: `Grand Kokapet Villa Live Auction ${timestamp}`,
      startingBid: 5000000,
      reservePrice: 6000000,
      minBidIncrement: 100000,
      emdAmount: 250000,
      startTime: new Date(now - 60000).toISOString(), // 1 minute in the past (active)
      endTime: new Date(now + 3600000).toISOString(),  // 1 hour in the future
      terms: 'Non-refundable EMD for defaulting highest bidder.',
    };

    it('should reject auction creation by non-owner buyer (403)', async () => {
      const res = await request(app)
        .post('/api/v1/auctions')
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({
          ...auctionPayload,
          property: createdPropertyId,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should reject auction creation when property does not exist (404)', async () => {
      const nonExistentId = new Types.ObjectId().toString();
      const res = await request(app)
        .post('/api/v1/auctions')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          ...auctionPayload,
          property: nonExistentId,
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should successfully create active auction and transition property status to in-auction (201)', async () => {
      const res = await request(app)
        .post('/api/v1/auctions')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          ...auctionPayload,
          property: createdPropertyId,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('_id');

      createdAuctionId = res.body.data._id;
      expect(res.body.data.currentHighestBid).toBe(auctionPayload.startingBid);
      expect(res.body.data.status).toBe('active');

      // Verify property automatically transitioned to in-auction directly in MongoDB
      const dbProp = await Property.findById(createdPropertyId);
      expect(dbProp?.status).toBe('in-auction');
    });

    it('should list auction in active catalogue (200)', async () => {
      const res = await request(app).get('/api/v1/auctions?status=active');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((a: any) => a._id === createdAuctionId)).toBe(true);
    });

    it('should retrieve auction details by ID (200)', async () => {
      const res = await request(app).get(`/api/v1/auctions/${createdAuctionId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdAuctionId);
      expect(res.body.data.property).toBeDefined();
    });
  });

  // =========================================================================
  // 2. BIDDER REGISTRATION & EMD ESCROW LOCKING
  // =========================================================================
  describe('2. Bidder Registration & EMD Escrow Locking', () => {
    it('should reject bid placement from unregistered / unapproved bidder (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/bid`)
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({ bidAmount: 5200000 });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/approved registration/i);
    });

    it('should lock EMD escrow deposit for Bidder 1 and approve eligibility (200)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/lock-emd`)
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({ depositAmount: 250000 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('approved');
      expect(res.body.data.escrowStatus).toBe('held');

      // Database verification
      const dbReg = await AuctionRegistration.findOne({
        auction: createdAuctionId,
        user: bidder1Id,
      });
      expect(dbReg).not.toBeNull();
      expect(dbReg?.depositPaid).toBe(true);
      expect(dbReg?.status).toBe('approved');
    });

    it('should lock EMD escrow deposit for Bidder 2 and approve eligibility (200)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/lock-emd`)
        .set('Authorization', `Bearer ${bidder2Token}`)
        .send({ depositAmount: 250000 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('approved');
    });

    it('should confirm bidder approval via /my-registration endpoint (200)', async () => {
      const res = await request(app)
        .get(`/api/v1/auctions/${createdAuctionId}/my-registration`)
        .set('Authorization', `Bearer ${bidder1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.isRegistered).toBe(true);
      expect(res.body.data.isApprovedBidder).toBe(true);
    });
    it('should reject duplicate EMD escrow locking when already held (400)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/lock-emd`)
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({ depositAmount: 250000 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already locked/i);
    });

    it('should reject EMD locking for malformed non-ObjectId auction parameter (400 or 404)', async () => {
      const res = await request(app)
        .post('/api/v1/auctions/invalid-mongo-id-xyz/lock-emd')
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({ depositAmount: 250000 });

      expect([400, 404]).toContain(res.status);
    });
  });

  // =========================================================================
  // 3. LIVE BIDDING & OUTBIDDING WORKFLOW
  // =========================================================================
  describe('3. Live Bidding & Outbidding Progression', () => {
    it('should reject bid amount lower than starting bid + minimum increment (400)', async () => {
      // currentHighestBid is 5,000,000. minBidIncrement is 100,000. Required: >= 5,100,000.
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/bid`)
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({ bidAmount: 5050000 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/at least/i);
    });

    it('should allow Bidder 1 to place valid bid of ₹5,500,000 (200)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/bid`)
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({ bidAmount: 5500000 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.currentHighestBid).toBe(5500000);
      expect(res.body.data.highestBidder.toString()).toBe(bidder1Id.toString());

      // DB verification
      const dbAuction = await Auction.findById(createdAuctionId);
      expect(dbAuction?.currentHighestBid).toBe(5500000);
      expect(dbAuction?.highestBidder?.toString()).toBe(bidder1Id.toString());
    });

    it('should reject a subsequent bid equal to current highest bid (400)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/bid`)
        .set('Authorization', `Bearer ${bidder2Token}`)
        .send({ bidAmount: 5500000 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/at least/i);
    });

    it('should allow Bidder 2 to outbid with ₹6,200,000 meeting reserve price (200)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/bid`)
        .set('Authorization', `Bearer ${bidder2Token}`)
        .send({ bidAmount: 6200000 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.currentHighestBid).toBe(6200000);
      expect(res.body.data.highestBidder.toString()).toBe(bidder2Id.toString());
    });
  });

  // =========================================================================
  // 4. AUCTION CONCLUSION & WINNER DECLARATION
  // =========================================================================
  describe('4. Auction Conclusion & Winner Declaration', () => {
    it('should reject auction completion by non-owner (403)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/complete`)
        .set('Authorization', `Bearer ${bidder1Token}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should allow owner to complete auction, declare winner, and update property status to sold (200)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/complete`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('completed');
      expect(res.body.data.winnerId.toString()).toBe(bidder2Id.toString());
      expect(res.body.data.winningBidAmount).toBe(6200000);

      // Verify property automatically transitioned to sold directly in MongoDB
      const dbProp = await Property.findById(createdPropertyId);
      expect(dbProp?.status).toBe('sold');
    });

    it('should reject placing new bids on an already completed auction (400)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/bid`)
        .set('Authorization', `Bearer ${bidder1Token}`)
        .send({ bidAmount: 7000000 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/active/i);
    });

    it('should verify won auction endpoint for Bidder 2 (200)', async () => {
      const res = await request(app)
        .get('/api/v1/auctions/won')
        .set('Authorization', `Bearer ${bidder2Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((a: any) => a.auctionId === createdAuctionId || a._id === createdAuctionId)).toBe(true);
    });
  });

  // =========================================================================
  // 5. ESCROW SETTLEMENT & TEARDOWN
  // =========================================================================
  describe('5. Escrow Settlement & Final State', () => {
    let reg1Id: string;

    it('should reject unauthorized non-owner from settling escrow (403)', async () => {
      const reg1 = await AuctionRegistration.findOne({
        auction: createdAuctionId,
        user: bidder1Id,
      });
      expect(reg1).not.toBeNull();
      reg1Id = reg1!._id.toString();

      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/emd/settle/${reg1Id}`)
        .set('Authorization', `Bearer ${bidder2Token}`)
        .send({
          decision: 'refund',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should settle escrow for Bidder 1 (refund for outbid participant) (200)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/emd/settle/${reg1Id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          decision: 'refund',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should reject re-settling an escrow that has already been settled (400)', async () => {
      const res = await request(app)
        .post(`/api/v1/auctions/${createdAuctionId}/emd/settle/${reg1Id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          decision: 'refund',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/cannot be settled/i);
    });

    it('should verify property final state shows status: sold (200)', async () => {
      const res = await request(app).get(`/api/v1/properties/${createdPropertyId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('sold');
    });
  });
});
