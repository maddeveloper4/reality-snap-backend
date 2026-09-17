import { expireStaleListings } from '../../src/jobs/listing-expiry.job';
import { Property, PROPERTY_EXPIRY_DAYS } from '../../src/modules/property/property.model';
import { cacheInvalidateNamespace } from '../../src/utils/cache.service';
import { sendEmail } from '../../src/utils/email.service';
import { NotificationService } from '../../src/modules/notification/notification.service';
import { Types } from 'mongoose';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/utils/email.service', () => ({
  sendEmail: jest.fn().mockResolvedValue({}),
}));
jest.mock('../../src/modules/notification/notification.service', () => ({
  NotificationService: {
    createNotification: jest.fn().mockResolvedValue({}),
  },
}));
jest.mock('../../src/utils/cache.service', () => ({
  cacheInvalidateNamespace: jest.fn().mockResolvedValue(true),
  CACHE_KEYS: { propertyList: 'property:list' },
}));
jest.mock('../../src/config/logger.config', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    error: jest.fn(),
  },
}));

describe('Unit: 45-Day Property Listing Expiry Job', () => {
  const ownerId = new Types.ObjectId().toString();
  const propId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should transition expired listings (expiresAt <= now) to "expired" and alert owners', async () => {
    const expiredProp = {
      _id: propId,
      title: 'Luxury 3BHK Penthouse',
      owner: {
        _id: ownerId,
        name: 'Suresh Sharma',
        email: 'suresh@example.com',
      },
      status: 'available',
      expiresAt: new Date(Date.now() - 1000 * 60 * 60),
    };

    // Mock query with populate
    (Property.find as jest.Mock)
      .mockReturnValueOnce({
        populate: jest.fn().mockResolvedValue([expiredProp]),
      }) // staleProperties
      .mockReturnValueOnce({
        populate: jest.fn().mockResolvedValue([]),
      }); // impendingExpiringProperties

    (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

    const result = await expireStaleListings();

    expect(result.expiredCount).toBe(1);
    expect(Property.updateMany).toHaveBeenCalledWith(
      { status: 'available', expiresAt: { $ne: null, $lte: expect.any(Date) } },
      { $set: { status: 'expired' } }
    );
    expect(cacheInvalidateNamespace).toHaveBeenCalledWith('property:list');

    // Verify in-app notification sent to owner
    expect(NotificationService.createNotification).toHaveBeenCalledWith(
      ownerId,
      expect.objectContaining({
        title: 'Property Listing Expired',
        type: 'property_update',
      })
    );

    // Verify email sent to owner
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'suresh@example.com',
        subject: expect.stringContaining('Luxury 3BHK Penthouse'),
      })
    );
  });

  it('should send 5-day advance renewal reminder notices on Day 40', async () => {
    const impendingProp = {
      _id: propId,
      title: 'Commercial Office Space Hitech City',
      owner: {
        _id: ownerId,
        name: 'Vikram Reddy',
        email: 'vikram@example.com',
      },
      status: 'available',
      expiresAt: new Date(Date.now() + 4.5 * 24 * 60 * 60 * 1000), // ~4.5 days out
    };

    (Property.find as jest.Mock)
      .mockReturnValueOnce({
        populate: jest.fn().mockResolvedValue([]),
      }) // staleProperties
      .mockReturnValueOnce({
        populate: jest.fn().mockResolvedValue([impendingProp]),
      }); // impendingExpiringProperties

    (Property.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 0 });

    const result = await expireStaleListings();

    expect(result.expiredCount).toBe(0);
    expect(result.reminderCount).toBe(1);

    // Verify warning email sent
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'vikram@example.com',
        subject: expect.stringContaining('Expires in'),
      })
    );

    // Verify warning in-app notification sent
    expect(NotificationService.createNotification).toHaveBeenCalledWith(
      ownerId,
      expect.objectContaining({
        title: 'Property Listing Expiring Soon',
        type: 'property_update',
      })
    );
  });
});
