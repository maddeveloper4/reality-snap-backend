import { syncAuctionStatuses } from '../../src/jobs/auction-status.job';
import { expireStaleListings } from '../../src/jobs/listing-expiry.job';
import { refreshLocationStatistics } from '../../src/jobs/location-stats.job';
import {
  startScheduledJobs,
  stopScheduledJobs,
  runSafely,
  JOBS,
  ScheduledJob,
} from '../../src/jobs';

import { expireListingBoosts } from '../../src/jobs/listing-boost-expiry.job';
import { purgeExpiredOtps } from '../../src/jobs/otp-cleanup.job';

// --- Mock all Mongoose models ---
jest.mock('../../src/modules/auction/auction.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/payment/subscription.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/modules/notification/failed-notification.model');

// --- Mock cache utilities ---
jest.mock('../../src/utils/cache.service', () => ({
  cacheInvalidateNamespace: jest.fn().mockResolvedValue(undefined),
  CACHE_KEYS: {
    auctionList: 'auction:list',
    auctionDetail: 'auction:detail',
    propertyList: 'property:list',
    contentLocation: 'content:location',
  },
}));

// --- Mock logger ---
jest.mock('../../src/config/logger.config', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    error: jest.fn(),
  },
}));

// --- Mock config ---
jest.mock('../../src/config/env.config', () => ({
  config: {
    isTest: false,
    openai: { apiKey: 'test-key', model: 'gpt-4o' },
    email: { sendgrid: { apiKey: 'SG.test', fromEmail: 'test@example.com', fromName: 'Test' } },
    sms: { twilio: { accountSid: 'AC123', authToken: 'auth', phoneNumber: '+1234567890' } },
    firebase: { projectId: 'test', privateKey: 'key' },
    storage: { aws: {} },
    app: { port: 5001 },
  },
}));

import { Auction } from '../../src/modules/auction/auction.model';
import { Property } from '../../src/modules/property/property.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { User } from '../../src/modules/user/user.model';
import { cacheInvalidateNamespace } from '../../src/utils/cache.service';


// ─────────────────────────────────────────────────────────────
describe('Unit: Jobs – syncAuctionStatuses', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should transition "upcoming" auctions to "active"', async () => {
    const fakeAuctions = [{ _id: 'a1' }, { _id: 'a2' }];
    (Auction.find as jest.Mock)
      .mockReturnValueOnce({ select: jest.fn().mockResolvedValue(fakeAuctions) }) // startingSoon
      .mockReturnValueOnce({ select: jest.fn().mockResolvedValue([]) });            // finished
    (Auction.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 2 });

    await syncAuctionStatuses();

    expect(Auction.updateMany).toHaveBeenCalledWith(
      { _id: { $in: ['a1', 'a2'] } },
      { $set: { status: 'active' } }
    );
    expect(cacheInvalidateNamespace).toHaveBeenCalledWith('auction:list');
  });

  it('should transition "active" auctions to "completed"', async () => {
    const endedAuctions = [{ _id: 'b1', highestBidder: null, currentHighestBid: 0 }];
    (Auction.find as jest.Mock)
      .mockReturnValueOnce({ select: jest.fn().mockResolvedValue([]) })              // startingSoon — none
      .mockResolvedValueOnce(endedAuctions);                                         // finished
    (Auction.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

    await syncAuctionStatuses();

    expect(Auction.updateOne).toHaveBeenCalledWith(
      { _id: 'b1' },
      expect.objectContaining({
        $set: expect.objectContaining({ status: 'completed' }),
      })
    );
    expect(cacheInvalidateNamespace).toHaveBeenCalledWith('auction:detail');
  });

  it('should not call updateOne when no auctions are found', async () => {
    (Auction.find as jest.Mock)
      .mockReturnValueOnce({ select: jest.fn().mockResolvedValue([]) })
      .mockResolvedValueOnce([]);

    await syncAuctionStatuses();

    expect(Auction.updateOne).not.toHaveBeenCalled();
    expect(cacheInvalidateNamespace).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('Unit: Jobs – expireStaleListings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Subscription.find as jest.Mock).mockResolvedValue([]);
  });

  it('should expire stale listings and invalidate cache', async () => {
    (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 5 });

    await expireStaleListings();

    expect(Property.updateMany).toHaveBeenCalledWith(
      { status: 'available', expiresAt: { $ne: null, $lte: expect.any(Date) } },
      { $set: { status: 'expired' } }
    );
    expect(cacheInvalidateNamespace).toHaveBeenCalledWith('property:list');
  });

  it('should not invalidate cache if no listings expired', async () => {
    (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 0 });

    await expireStaleListings();

    expect(cacheInvalidateNamespace).not.toHaveBeenCalled();
  });
});


// ─────────────────────────────────────────────────────────────
describe('Unit: Jobs – refreshLocationStatistics', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should run aggregate and invalidate location cache', async () => {
    const fakeAggregates = [
      { _id: { city: 'Hyderabad', locality: 'Jubilee Hills' }, propertyCount: 50, averagePrice: 9000000 },
    ];
    (Property.aggregate as jest.Mock).mockResolvedValue(fakeAggregates);

    await refreshLocationStatistics();

    expect(Property.aggregate).toHaveBeenCalled();
    expect(cacheInvalidateNamespace).toHaveBeenCalledWith('content:location');
  });

  it('should not invalidate cache if aggregates are empty', async () => {
    (Property.aggregate as jest.Mock).mockResolvedValue([]);

    await refreshLocationStatistics();

    expect(cacheInvalidateNamespace).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('Unit: Jobs – Job Scheduler (index)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    stopScheduledJobs();
  });

  afterEach(() => {
    stopScheduledJobs();
    jest.useRealTimers();
  });

  it('JOBS array should declare 17 scheduled jobs', () => {
    expect(JOBS).toHaveLength(17);
    expect(JOBS.map((j) => j.name)).toEqual([
      'auction-status',
      'notification-retry',
      'otp-cleanup',
      'subscription-lifecycle',
      'listing-expiry',
      'listing-boost-expiry',
      'verification-processing',
      'auction-reminders',
      'lead-followup',
      'project-timeline',
      'ai-score-batch',
      'location-stats',
      'hotspots-aggregation',
      'analytics-aggregation',
      'saved-search-digest',
      'media-cleanup',
      'audit-cleanup',
    ]);
  });

  it('runSafely should skip overlapping execution for same job', async () => {
    let resolveFirst!: () => void;
    // First run stays suspended until we manually resolve it
    const firstRunPromise = new Promise<void>((res) => { resolveFirst = res; });
    const runFn = jest.fn()
      .mockImplementationOnce(() => firstRunPromise)
      .mockResolvedValue(undefined);

    const job: ScheduledJob = { name: 'test-overlap', intervalMs: 1000, run: runFn };

    // Kick off first execution without awaiting
    const firstExecution = runSafely(job);
    // Second call should be skipped while first is still running
    await runSafely(job);

    // Now let the first one finish
    resolveFirst();
    await firstExecution;

    // runFn should have been called only once (second call was skipped)
    expect(runFn).toHaveBeenCalledTimes(1);
  });

  it('runSafely should catch errors and not throw', async () => {
    const crashJob: ScheduledJob = {
      name: 'crash-job',
      intervalMs: 1000,
      run: jest.fn().mockRejectedValue(new Error('DB failure')),
    };

    await expect(runSafely(crashJob)).resolves.toBeUndefined();
  });

  it('startScheduledJobs should NOT register timers when config.isTest is true', async () => {
    const { config } = await import('../../src/config/env.config');
    (config as any).isTest = true;

    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    startScheduledJobs();
    expect(setIntervalSpy).not.toHaveBeenCalled();

    (config as any).isTest = false;
    setIntervalSpy.mockRestore();
  });
});

// ─────────────────────────────────────────────────────────────
describe('Unit: Jobs – expireListingBoosts', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should demote expired featured listings to basic tier and invalidate cache', async () => {
    (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 3 });

    await expireListingBoosts();

    expect(Property.updateMany).toHaveBeenCalledWith(
      {
        $or: [
          { isFeatured: true, featuredExpiresAt: { $ne: null, $lte: expect.any(Date) } },
          { listingTier: { $in: ['featured', 'premium'] }, boostExpiresAt: { $ne: null, $lte: expect.any(Date) } },
        ],
      },
      {
        $set: {
          isFeatured: false,
          listingTier: 'basic',
        },
      }
    );
    expect(cacheInvalidateNamespace).toHaveBeenCalledWith('property:list');
  });

  it('should not invalidate cache if no boosts expired', async () => {
    (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 0 });

    await expireListingBoosts();

    expect(cacheInvalidateNamespace).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────
describe('Unit: Jobs – purgeExpiredOtps', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should unset expired OTPs from user documents', async () => {
    (User.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 12 });

    await purgeExpiredOtps();

    expect(User.updateMany).toHaveBeenCalledWith(
      { 'otp.expiresAt': { $lte: expect.any(Date) } },
      { $unset: { otp: 1 } }
    );
  });
});

