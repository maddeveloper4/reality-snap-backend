import { processSubscriptionLifecycle } from '../../src/jobs/subscription-lifecycle.job';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';
import { Types } from 'mongoose';

jest.mock('../../src/modules/payment/subscription.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/utils/email.service', () => ({
  sendEmail: jest.fn().mockResolvedValue({}),
}));
jest.mock('../../src/utils/cache.service', () => ({
  cacheInvalidateNamespace: jest.fn().mockResolvedValue(true),
  CACHE_KEYS: { propertyList: 'properties' },
}));

describe('Unit: Subscription Lifecycle & Expiration Job', () => {
  const userId = new Types.ObjectId().toString();
  const subId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should identify expired subscriptions, update status, and demote property tiers', async () => {
    const expiredSub = {
      _id: subId,
      user: userId,
      plan: 'gold',
      status: 'active',
      endDate: new Date(Date.now() - 1000 * 60 * 60 * 24),
    };

    (Subscription.find as jest.Mock)
      .mockResolvedValueOnce([expiredSub]) // for lapsed subscriptions
      .mockResolvedValueOnce([]); // for impending expiring subscriptions

    (Subscription.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 1 });
    (User.findById as jest.Mock).mockResolvedValue({ name: 'Jane Doe', email: 'jane@example.com' });
    (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 2 });

    const result = await processSubscriptionLifecycle();

    expect(result.expiredCount).toBe(1);
    expect(Subscription.updateMany).toHaveBeenCalledWith(
      { _id: { $in: [subId] } },
      { $set: { status: 'expired', autoRenew: false } }
    );
    expect(Property.updateMany).toHaveBeenCalledWith(
      { owner: { $in: [userId] }, listingTier: { $in: ['featured', 'premium'] } },
      { $set: { listingTier: 'standard', isFeatured: false } }
    );
  });

  it('should send reminder emails for impending expiring subscriptions', async () => {
    const impendingSub = {
      _id: subId,
      user: userId,
      plan: 'platinum',
      status: 'active',
      endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2.5),
    };

    (Subscription.find as jest.Mock)
      .mockResolvedValueOnce([]) // for lapsed subscriptions
      .mockResolvedValueOnce([impendingSub]); // for impending expiring subscriptions

    (User.findById as jest.Mock).mockResolvedValue({ name: 'John Doe', email: 'john@example.com' });

    const result = await processSubscriptionLifecycle();

    expect(result.expiredCount).toBe(0);
    expect(result.reminderCount).toBe(1);
  });
});
