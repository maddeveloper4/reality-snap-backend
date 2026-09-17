import { NotificationService } from '../../src/modules/notification/notification.service';
import { Notification } from '../../src/modules/notification/notification.model';
import { NotificationPreferences } from '../../src/modules/notification/notification-preferences.model';
import { User } from '../../src/modules/user/user.model';
import * as socketModule from '../../src/socket';
import { FCMService } from '../../src/services/fcm.service';
import { Types } from 'mongoose';

jest.mock('../../src/modules/notification/notification.model');
jest.mock('../../src/modules/notification/notification-preferences.model');
jest.mock('../../src/modules/user/user.model');
jest.mock('../../src/socket');
jest.mock('../../src/services/fcm.service');

describe('Unit: Notification Service', () => {
  const userId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createNotification', () => {
    it('should create a notification document and emit via socket', async () => {
      const mockCreated = {
        _id: new Types.ObjectId(),
        user: new Types.ObjectId(userId),
        title: 'New Lead Received',
        message: 'A buyer requested info on your property.',
        type: 'lead',
        isRead: false,
      };

      (NotificationPreferences.findOne as jest.Mock).mockResolvedValueOnce(null);
      (Notification.create as jest.Mock).mockResolvedValueOnce(mockCreated);
      (User.findById as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue({
          _id: userId,
          preferences: { notifications: true },
          deviceTokens: [{ token: 'fcm_token_123', platform: 'android' }],
        }),
      });

      const result = await NotificationService.createNotification(userId, {
        title: 'New Lead Received',
        message: 'A buyer requested info on your property.',
        type: 'lead',
      });

      expect(Notification.create).toHaveBeenCalled();
      expect(socketModule.emitUserNotification).toHaveBeenCalledWith(
        userId,
        expect.objectContaining({
          id: mockCreated._id.toString(),
          title: mockCreated.title,
          message: mockCreated.message,
          type: mockCreated.type,
        })
      );
      expect(result).toEqual(mockCreated);
    });

    it('should suppress notification when category preference is disabled', async () => {
      (NotificationPreferences.findOne as jest.Mock).mockResolvedValueOnce({
        categories: { leads: false, propertyAlerts: true, auctionUpdates: true, marketing: false },
        channels: { push: true, email: true, sms: true, whatsapp: false },
        frequency: 'instant',
      });

      const result = await NotificationService.createNotification(userId, {
        title: 'New Lead Received',
        message: 'A buyer requested info on your property.',
        type: 'lead',
      });

      expect(result).toBeNull();
      expect(Notification.create).not.toHaveBeenCalled();
      expect(socketModule.emitUserNotification).not.toHaveBeenCalled();
    });

    it('should suppress notification when frequency is muted', async () => {
      (NotificationPreferences.findOne as jest.Mock).mockResolvedValueOnce({
        categories: { leads: true, propertyAlerts: true, auctionUpdates: true, marketing: false },
        channels: { push: true, email: true, sms: true, whatsapp: false },
        frequency: 'muted',
      });

      const result = await NotificationService.createNotification(userId, {
        title: 'Property Update',
        message: 'Price drop on your saved property.',
        type: 'property_update',
      });

      expect(result).toBeNull();
      expect(Notification.create).not.toHaveBeenCalled();
    });

    it('should skip push dispatch when channels.push is disabled in preferences', async () => {
      const mockCreated = {
        _id: new Types.ObjectId(),
        user: new Types.ObjectId(userId),
        title: 'Auction Alert',
        message: 'Auction starts soon.',
        type: 'auction',
        isRead: false,
      };

      (NotificationPreferences.findOne as jest.Mock).mockResolvedValueOnce({
        categories: { leads: true, propertyAlerts: true, auctionUpdates: true, marketing: false },
        channels: { push: false, email: true, sms: true, whatsapp: false },
        frequency: 'instant',
      });
      (Notification.create as jest.Mock).mockResolvedValueOnce(mockCreated);

      const result = await NotificationService.createNotification(userId, {
        title: 'Auction Alert',
        message: 'Auction starts soon.',
        type: 'auction',
      });

      expect(Notification.create).toHaveBeenCalled();
      expect(socketModule.emitUserNotification).toHaveBeenCalledWith(
        userId,
        expect.objectContaining({
          id: mockCreated._id.toString(),
          title: mockCreated.title,
          message: mockCreated.message,
          type: mockCreated.type,
        })
      );
      expect(User.findById).not.toHaveBeenCalled();
      expect(FCMService.sendPushNotification).not.toHaveBeenCalled();
      expect(result).toEqual(mockCreated);
    });
  });

  describe('getNotifications', () => {
    it('should fetch user notifications sorted by createdAt descending with pagination', async () => {
      const mockNotifications = [
        { _id: new Types.ObjectId(), title: 'Note 1' },
        { _id: new Types.ObjectId(), title: 'Note 2' },
      ];

      const mockLimit = jest.fn().mockResolvedValue(mockNotifications);
      const mockSkip = jest.fn().mockReturnValue({ limit: mockLimit });
      const mockSort = jest.fn().mockReturnValue({ skip: mockSkip });
      (Notification.find as jest.Mock).mockReturnValue({ sort: mockSort });
      (Notification.countDocuments as jest.Mock).mockResolvedValue(2);

      const result = await NotificationService.getNotifications(userId);

      expect(Notification.find).toHaveBeenCalled();
      expect(mockSort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
      expect(mockSkip).toHaveBeenCalledWith(0);
      expect(mockLimit).toHaveBeenCalledWith(10);
      expect(result.notifications).toEqual(mockNotifications);
      expect(result.meta).toBeDefined();
      expect(result.meta.total).toBe(2);
    });
  });

  describe('markAsRead', () => {
    it('should update single notification when notificationId is supplied', async () => {
      const notifId = new Types.ObjectId().toString();
      (Notification.updateOne as jest.Mock).mockResolvedValueOnce({ modifiedCount: 1 });

      await NotificationService.markAsRead(userId, notifId);

      expect(Notification.updateOne).toHaveBeenCalledWith(
        { _id: notifId, user: userId },
        { $set: { isRead: true } }
      );
    });

    it('should update all user notifications when notificationId is omitted', async () => {
      (Notification.updateMany as jest.Mock).mockResolvedValueOnce({ modifiedCount: 3 });

      await NotificationService.markAsRead(userId);

      expect(Notification.updateMany).toHaveBeenCalledWith(
        { user: userId },
        { $set: { isRead: true } }
      );
    });
  });

  describe('deleteNotification', () => {
    it('should delete specified notification for the given user', async () => {
      const notifId = new Types.ObjectId().toString();
      (Notification.deleteOne as jest.Mock).mockResolvedValueOnce({ deletedCount: 1 });

      const result = await NotificationService.deleteNotification(userId, notifId);

      expect(Notification.deleteOne).toHaveBeenCalled();
      expect(result.message).toBe('Notification deleted successfully');
    });
  });

  describe('Push Token Lifecycle', () => {
    it('should register push token with deduplication', async () => {
      (User.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      await NotificationService.registerPushToken(userId, 'token_abc', 'ios');

      expect(User.updateOne).toHaveBeenCalledTimes(2);
      expect(User.updateOne).toHaveBeenNthCalledWith(
        1,
        { _id: userId },
        { $pull: { deviceTokens: { token: 'token_abc' } } }
      );
      expect(User.updateOne).toHaveBeenNthCalledWith(
        2,
        { _id: userId },
        expect.objectContaining({
          $push: {
            deviceTokens: expect.objectContaining({
              token: 'token_abc',
              platform: 'ios',
            }),
          },
        })
      );
    });

    it('should remove push token', async () => {
      (User.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      await NotificationService.removePushToken(userId, 'token_to_remove');

      expect(User.updateOne).toHaveBeenCalledWith(
        { _id: userId },
        { $pull: { deviceTokens: { token: 'token_to_remove' } } }
      );
    });

    it('should clean multiple invalid tokens', async () => {
      (User.updateOne as jest.Mock).mockResolvedValue({ modifiedCount: 1 });

      await NotificationService.cleanInvalidTokens(userId, ['bad_1', 'bad_2']);

      expect(User.updateOne).toHaveBeenCalledWith(
        { _id: userId },
        { $pull: { deviceTokens: { token: { $in: ['bad_1', 'bad_2'] } } } }
      );
    });
  });

  describe('Notification Preferences', () => {
    it('should create default preferences if none exist', async () => {
      (NotificationPreferences.findOne as jest.Mock).mockResolvedValueOnce(null);
      const mockCreatedPref = {
        user: new Types.ObjectId(userId),
        channels: { push: true, email: true, sms: true, whatsapp: false },
        categories: { leads: true, propertyAlerts: true, auctionUpdates: true, marketing: false },
        frequency: 'instant',
      };
      (NotificationPreferences.create as jest.Mock).mockResolvedValueOnce(mockCreatedPref);

      const result = await NotificationService.getPreferences(userId);

      expect(NotificationPreferences.create).toHaveBeenCalled();
      expect(result).toEqual(mockCreatedPref);
    });

    it('should return existing preferences if found', async () => {
      const existingPref = {
        user: new Types.ObjectId(userId),
        channels: { push: true, email: false, sms: false, whatsapp: false },
      };
      (NotificationPreferences.findOne as jest.Mock).mockResolvedValueOnce(existingPref);

      const result = await NotificationService.getPreferences(userId);

      expect(NotificationPreferences.create).not.toHaveBeenCalled();
      expect(result).toEqual(existingPref);
    });

    it('should update channels and frequency', async () => {
      const existingDoc = {
        user: new Types.ObjectId(userId),
        channels: { push: true, email: true, sms: true, whatsapp: false },
        categories: { leads: true, propertyAlerts: true },
        frequency: 'instant',
        save: jest.fn().mockResolvedValue(true),
      };
      (NotificationPreferences.findOne as jest.Mock).mockResolvedValueOnce(existingDoc);

      const updated = await NotificationService.updatePreferences(userId, {
        channels: { email: false },
        frequency: 'daily',
      });

      expect(existingDoc.channels.email).toBe(false);
      expect(existingDoc.frequency).toBe('daily');
      expect(existingDoc.save).toHaveBeenCalled();
      expect(updated).toBe(existingDoc);
    });
  });
});
