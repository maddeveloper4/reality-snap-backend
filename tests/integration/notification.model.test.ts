import { TestMongoContainer } from '../helpers/mongoContainer';
import { Notification } from '../../src/modules/notification/notification.model';
import { NotificationPreferences } from '../../src/modules/notification/notification-preferences.model';
import { User } from '../../src/modules/user/user.model';
import mongoose from 'mongoose';

describe('Integration: Notification & Preferences Models with Real MongoDB Container', () => {
  let userId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const user = await User.create({
      name: 'Notification User',
      email: 'notif.user@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    userId = user._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create notifications and query unread count', async () => {
    await Notification.create([
      {
        user: userId,
        title: 'Property Price Drop',
        message: 'A saved property reduced its price by 5%.',
        type: 'property_update',
        isRead: false,
      },
      {
        user: userId,
        title: 'Auction Reminder',
        message: 'Bidding opens in 1 hour.',
        type: 'auction',
        isRead: true,
      },
    ]);

    const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
    expect(unreadCount).toBe(1);

    const notifications = await Notification.find({ user: userId }).sort({ createdAt: -1 });
    expect(notifications.length).toBe(2);
  });

  it('should enforce unique user constraint on NotificationPreferences', async () => {
    await NotificationPreferences.create({
      user: userId,
      channels: { push: true, email: false, sms: false, whatsapp: false },
      frequency: 'daily',
    });

    await NotificationPreferences.syncIndexes();

    await expect(
      NotificationPreferences.create({
        user: userId,
        channels: { push: true, email: true, sms: true, whatsapp: true },
        frequency: 'instant',
      })
    ).rejects.toThrow();
  });
});
