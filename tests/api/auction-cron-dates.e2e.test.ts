import request from 'supertest';
import { Types } from 'mongoose';
import app from '../../src/app';
import { TestMongoContainer } from '../helpers/mongoContainer';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import { Auction } from '../../src/modules/auction/auction.model';
import { AuctionRegistration } from '../../src/modules/auction/auction-registration.model';
import { syncAuctionStatuses } from '../../src/jobs/auction-status.job';
import { runSafely, ScheduledJob } from '../../src/jobs';

describe('Auction Cron Job, Dates, & Status Lifecycle Audit Suite', () => {
  const ts = Date.now();

  const sellerCredentials = {
    name: `Seller ${ts}`,
    email: `seller.${ts}@test.realitysnap.com`,
    password: 'Password123!',
    phone: '+919988776601',
    role: 'owner' as const,
  };

  const bidderCredentials = {
    name: `Bidder ${ts}`,
    email: `bidder.${ts}@test.realitysnap.com`,
    password: 'Password123!',
    phone: '+919988776602',
    role: 'buyer' as const,
  };

  let sellerToken: string;
  let sellerId: string;
  let bidderToken: string;
  let bidderId: string;
  let basePropertyId: string;

  const createTestProperty = async (owner: string, title: string, status: string = 'available') => {
    const slugSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    return Property.create({
      owner: new Types.ObjectId(owner),
      title,
      slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${slugSuffix}`,
      description: 'Auction prime property description',
      price: 2500000,
      listingType: 'sale',
      propertyType: 'apartment',
      status,
      address: {
        locality: 'Bandra',
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
      },
      features: {
        bedrooms: 3,
        bathrooms: 2,
        areaSqFt: 1500,
      },
    });
  };

  beforeAll(async () => {
    await TestMongoContainer.connect();

    // 1. Create Seller
    const sRes = await request(app).post('/api/v1/auth/register').send(sellerCredentials);
    sellerToken = sRes.body.data.accessToken;
    sellerId = sRes.body.data.user._id;

    // 2. Create Bidder
    const bRes = await request(app).post('/api/v1/auth/register').send(bidderCredentials);
    bidderToken = bRes.body.data.accessToken;
    bidderId = bRes.body.data.user._id;

    // 3. Create Seed Property directly
    const baseProp = await createTestProperty(sellerId, `Base Seed Property ${ts}`);
    basePropertyId = baseProp._id.toString();
  }, 60000);

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  // ─────────────────────────────────────────────────────────────
  // 1. INITIAL STATUS DERIVATION ON CREATION
  // ─────────────────────────────────────────────────────────────
  describe('1. Initial Auction Creation & Status Derivation', () => {
    it('1.1: should derive status as "upcoming" when startTime is in future', async () => {
      const now = Date.now();
      const startTime = new Date(now + 3600 * 1000); // +1 hour
      const endTime = new Date(now + 7200 * 1000);   // +2 hours

      const prop = await createTestProperty(sellerId, 'Upcoming Test Prop');

      const res = await request(app)
        .post('/api/v1/auctions')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          property: prop._id.toString(),
          title: 'Upcoming Auction Test',
          startingBid: 1000000,
          minBidIncrement: 10000,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('upcoming');

      const updatedProp = await Property.findById(prop._id);
      expect(updatedProp?.status).toBe('in-auction');
    });

    it('1.2: should derive status as "active" when startTime is past and endTime is future', async () => {
      const now = Date.now();
      const startTime = new Date(now - 3600 * 1000); // 1 hour ago
      const endTime = new Date(now + 3600 * 1000);   // 1 hour in future

      const prop = await createTestProperty(sellerId, 'Active Test Prop');

      const res = await request(app)
        .post('/api/v1/auctions')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          property: prop._id.toString(),
          title: 'Immediate Active Auction Test',
          startingBid: 1000000,
          minBidIncrement: 10000,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('active');
    });

    it('1.3: should reject auction creation if endTime <= startTime', async () => {
      const now = Date.now();
      const startTime = new Date(now + 7200 * 1000);
      const endTime = new Date(now + 3600 * 1000); // Before startTime

      const res = await request(app)
        .post('/api/v1/auctions')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          property: basePropertyId,
          title: 'Invalid Time Auction',
          startingBid: 1000000,
          minBidIncrement: 10000,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/end time must be after start time/i);
    });
  });

  // ─────────────────────────────────────────────────────────────
  // 2. CRON JOB (syncAuctionStatuses) TRANSITIONS & LIFECYCLE
  // ─────────────────────────────────────────────────────────────
  describe('2. Cron Job syncAuctionStatuses Execution', () => {
    it('2.1: should transition "upcoming" auction to "active" when startTime has passed', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'Transition to Active Prop', 'in-auction');

      // Insert directly with status: 'upcoming', but startTime in the past
      const auction = await Auction.create({
        property: prop._id,
        title: 'Pending Activation Auction',
        startingBid: 2000000,
        minBidIncrement: 10000,
        currentHighestBid: 2000000,
        status: 'upcoming',
        startTime: new Date(now.getTime() - 10 * 60 * 1000), // 10 mins ago
        endTime: new Date(now.getTime() + 60 * 60 * 1000),   // 1 hr future
      });

      expect(auction.status).toBe('upcoming');

      // Execute Cron Job Tick
      await syncAuctionStatuses();

      const refreshed = await Auction.findById(auction._id);
      expect(refreshed?.status).toBe('active');
    });

    it('2.2: should transition "active" auction to "completed", assign winner, and mark property "sold" if reserve met', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'Sold Prop', 'in-auction');

      const auction = await Auction.create({
        property: prop._id,
        title: 'Concluding Winner Auction',
        startingBid: 2500000,
        reservePrice: 3000000,
        minBidIncrement: 50000,
        currentHighestBid: 3200000, // Above reserve price
        highestBidder: new Types.ObjectId(bidderId),
        status: 'active',
        startTime: new Date(now.getTime() - 120 * 60 * 1000), // 2 hrs ago
        endTime: new Date(now.getTime() - 5 * 60 * 1000),     // 5 mins ago (passed)
      });

      await AuctionRegistration.create({
        auction: auction._id,
        user: new Types.ObjectId(bidderId),
        status: 'pending',
      });

      // Execute Cron Job Tick
      await syncAuctionStatuses();

      const refreshedAuction = await Auction.findById(auction._id);
      expect(refreshedAuction?.status).toBe('completed');
      expect(refreshedAuction?.winnerId?.toString()).toBe(bidderId);
      expect(refreshedAuction?.winningBidAmount).toBe(3200000);
      expect(refreshedAuction?.completedAt).toBeDefined();

      const refreshedProp = await Property.findById(prop._id);
      expect(refreshedProp?.status).toBe('sold');

      const refreshedReg = await AuctionRegistration.findOne({ auction: auction._id, user: bidderId });
      expect(refreshedReg?.status).toBe('approved');
    });

    it('2.3: should mark auction "completed" but NO winner and revert property to "available" when no bids placed', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'No Bid Prop', 'in-auction');

      const auction = await Auction.create({
        property: prop._id,
        title: 'Unsold Auction No Bids',
        startingBid: 2500000,
        reservePrice: 3000000,
        minBidIncrement: 50000,
        currentHighestBid: 2500000,
        highestBidder: null, // No one bid
        status: 'active',
        startTime: new Date(now.getTime() - 120 * 60 * 1000),
        endTime: new Date(now.getTime() - 10 * 60 * 1000),
      });

      // Execute Cron Job Tick
      await syncAuctionStatuses();

      const refreshedAuction = await Auction.findById(auction._id);
      expect(refreshedAuction?.status).toBe('completed');
      expect(refreshedAuction?.winnerId).toBeNull();
      expect(refreshedAuction?.winningBidAmount).toBeNull();

      const refreshedProp = await Property.findById(prop._id);
      expect(refreshedProp?.status).toBe('available');
    });

    it('2.4: should NOT declare winner if highest bid was below reserve price', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'Reserve Unmet Prop', 'in-auction');

      const auction = await Auction.create({
        property: prop._id,
        title: 'Reserve Price Unmet Auction',
        startingBid: 3000000,
        reservePrice: 4500000, // Reserve is 45L
        minBidIncrement: 50000,
        currentHighestBid: 3500000, // Bid is only 35L (below reserve)
        highestBidder: new Types.ObjectId(bidderId),
        status: 'active',
        startTime: new Date(now.getTime() - 120 * 60 * 1000),
        endTime: new Date(now.getTime() - 5 * 60 * 1000),
      });

      // Execute Cron Job Tick
      await syncAuctionStatuses();

      const refreshedAuction = await Auction.findById(auction._id);
      expect(refreshedAuction?.status).toBe('completed');
      expect(refreshedAuction?.winnerId).toBeNull(); // Reserve was not met!
      expect(refreshedAuction?.winningBidAmount).toBeNull();

      const refreshedProp = await Property.findById(prop._id);
      expect(refreshedProp?.status).toBe('available');
    });

    it('2.5: should handle recovery if BOTH startTime and endTime were missed during server downtime', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'Downtime Recovery Prop', 'in-auction');

      // Auction remained 'upcoming' but both start and end passed hours ago
      const auction = await Auction.create({
        property: prop._id,
        title: 'Downtime Expired Auction',
        startingBid: 2000000,
        minBidIncrement: 10000,
        currentHighestBid: 2000000,
        highestBidder: null,
        status: 'upcoming',
        startTime: new Date(now.getTime() - 180 * 60 * 1000), // 3 hrs ago
        endTime: new Date(now.getTime() - 60 * 60 * 1000),    // 1 hr ago
      });

      // In a single cron run:
      // Step 1: upcoming -> active
      // Step 2: active -> completed
      await syncAuctionStatuses();

      const refreshedAuction = await Auction.findById(auction._id);
      expect(refreshedAuction?.status).toBe('completed');
    });
  });

  // ─────────────────────────────────────────────────────────────
  // 3. API ENDPOINT BEHAVIOR WITH DATES & STATUSES
  // ─────────────────────────────────────────────────────────────
  describe('3. API Endpoints Date & Status Query Verifications', () => {
    it('3.1: GET /api/v1/auctions/upcoming includes both upcoming AND active auctions with endTime in future', async () => {
      const now = new Date();

      // Create 1 pure upcoming
      const p1 = await createTestProperty(sellerId, 'Future Prop', 'in-auction');
      await Auction.create({
        property: p1._id,
        title: 'Pure Upcoming Auction',
        startingBid: 1000000,
        minBidIncrement: 10000,
        currentHighestBid: 1000000,
        status: 'upcoming',
        startTime: new Date(now.getTime() + 60 * 60 * 1000), // +1 hr
        endTime: new Date(now.getTime() + 120 * 60 * 1000),  // +2 hr
      });

      // Create 1 live active auction
      const p2 = await createTestProperty(sellerId, 'Live Prop', 'in-auction');
      await Auction.create({
        property: p2._id,
        title: 'Live Active Auction',
        startingBid: 1000000,
        minBidIncrement: 10000,
        currentHighestBid: 1000000,
        status: 'active',
        startTime: new Date(now.getTime() - 30 * 60 * 1000), // 30m ago
        endTime: new Date(now.getTime() + 60 * 60 * 1000),   // +1 hr
      });

      const res = await request(app).get('/api/v1/auctions/upcoming');
      expect(res.status).toBe(200);

      const titles = res.body.data.map((a: any) => a.title);
      expect(titles).toContain('Pure Upcoming Auction');
      expect(titles).toContain('Live Active Auction');
    });

    it('3.2: GET /api/v1/auctions/upcoming excludes expired auctions even if DB status is not yet completed', async () => {
      const now = new Date();
      const p3 = await createTestProperty(sellerId, 'Expired Active Prop', 'in-auction');

      // DB status is 'active' but endTime is in the past
      await Auction.create({
        property: p3._id,
        title: 'Expired But Active DB Auction',
        startingBid: 1000000,
        minBidIncrement: 10000,
        currentHighestBid: 1000000,
        status: 'active',
        startTime: new Date(now.getTime() - 120 * 60 * 1000),
        endTime: new Date(now.getTime() - 10 * 60 * 1000), // 10 mins ago
      });

      const res = await request(app).get('/api/v1/auctions/upcoming');
      expect(res.status).toBe(200);

      const titles = res.body.data.map((a: any) => a.title);
      // Because /upcoming applies filter.endTime = { $gte: new Date() }, expired auction is cleanly excluded!
      expect(titles).not.toContain('Expired But Active DB Auction');
    });

    it('3.3: GET /api/v1/auctions?status=active returns raw status: active without endTime filter', async () => {
      const res = await request(app).get('/api/v1/auctions?status=active');
      expect(res.status).toBe(200);

      const titles = res.body.data.map((a: any) => a.title);
      // In raw ?status=active query without upcoming alias, it returns the DB status match
      expect(titles).toContain('Expired But Active DB Auction');
    });
  });

  // ─────────────────────────────────────────────────────────────
  // 4. BIDDING TIME WINDOW ENFORCEMENT
  // ─────────────────────────────────────────────────────────────
  describe('4. Bidding Real-Time Date Validations', () => {
    it('4.1: should reject bid if auction is still "upcoming" (even if approved registered)', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'Upcoming Bid Prop', 'in-auction');

      const auction = await Auction.create({
        property: prop._id,
        title: 'Bidding Test Upcoming',
        startingBid: 1000000,
        minBidIncrement: 10000,
        currentHighestBid: 1000000,
        status: 'upcoming',
        startTime: new Date(now.getTime() + 60 * 60 * 1000),
        endTime: new Date(now.getTime() + 120 * 60 * 1000),
      });

      await AuctionRegistration.create({
        auction: auction._id,
        user: new Types.ObjectId(bidderId),
        status: 'approved',
      });

      const res = await request(app)
        .post(`/api/v1/auctions/${auction._id}/bid`)
        .set('Authorization', `Bearer ${bidderToken}`)
        .send({ bidAmount: 1050000 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/only allowed while the auction is active/i);
    });

    it('4.2: should reject bid if endTime has passed even if status in DB is still "active"', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'Ended Bid Prop', 'in-auction');

      // Active status in DB, but endTime is 2 minutes ago
      const auction = await Auction.create({
        property: prop._id,
        title: 'Bidding Test Time Passed',
        startingBid: 1000000,
        minBidIncrement: 10000,
        currentHighestBid: 1000000,
        status: 'active',
        startTime: new Date(now.getTime() - 60 * 60 * 1000),
        endTime: new Date(now.getTime() - 2 * 60 * 1000), // Past!
      });

      await AuctionRegistration.create({
        auction: auction._id,
        user: new Types.ObjectId(bidderId),
        status: 'approved',
      });

      const res = await request(app)
        .post(`/api/v1/auctions/${auction._id}/bid`)
        .set('Authorization', `Bearer ${bidderToken}`)
        .send({ bidAmount: 1050000 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/only allowed while the auction is active/i);
    });

    it('4.3: should accept bid if status is active and within [startTime, endTime]', async () => {
      const now = new Date();
      const prop = await createTestProperty(sellerId, 'Valid Live Bid Prop', 'in-auction');

      const auction = await Auction.create({
        property: prop._id,
        title: 'Valid Live Bidding Auction',
        startingBid: 1000000,
        minBidIncrement: 10000,
        currentHighestBid: 1000000,
        status: 'active',
        startTime: new Date(now.getTime() - 10 * 60 * 1000), // 10m ago
        endTime: new Date(now.getTime() + 50 * 60 * 1000),   // 50m future
      });

      await AuctionRegistration.create({
        auction: auction._id,
        user: new Types.ObjectId(bidderId),
        status: 'approved',
      });

      const res = await request(app)
        .post(`/api/v1/auctions/${auction._id}/bid`)
        .set('Authorization', `Bearer ${bidderToken}`)
        .send({ bidAmount: 1050000 });

      expect(res.status).toBe(200);
      expect(res.body.data.currentHighestBid).toBe(1050000);
      expect(res.body.data.highestBidder).toBe(bidderId);
    });
  });

  // ─────────────────────────────────────────────────────────────
  // 5. CRON SCHEDULER & CONCURRENCY GUARD
  // ─────────────────────────────────────────────────────────────
  describe('5. Cron Scheduler Configuration & Re-entrancy Safety', () => {
    it('5.1: runSafely prevents overlapping execution when job is currently running', async () => {
      let runCount = 0;
      let resolveFirstRun: () => void;

      const slowJob: ScheduledJob = {
        name: 'test-auction-concurrent-job',
        intervalMs: 1000,
        run: async () => {
          runCount++;
          await new Promise<void>((resolve) => {
            resolveFirstRun = resolve;
          });
        },
      };

      // Start first execution
      const promise1 = runSafely(slowJob);

      // Trigger second execution while first is in progress
      await runSafely(slowJob);

      // Finish first execution
      resolveFirstRun!();
      await promise1;

      // runCount should be exactly 1 because the second was skipped due to lock
      expect(runCount).toBe(1);
    });
  });
});
