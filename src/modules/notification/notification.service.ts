import { Notification, NotificationType } from './notification.model';
import { NotificationPreferences } from './notification-preferences.model';
import { Types } from 'mongoose';
import { emitUserNotification } from '../../socket';
import { User } from '../user/user.model';
import { FCMService } from '../../services/fcm.service';
import { parsePaginationParams, buildPaginationMeta, buildDeterministicSort } from '../../utils';

export class NotificationService {
  static async createNotification(
    userId: string,
    data: { title: string; message: string; type: NotificationType; link?: string }
  ) {
    // Check user notification preferences
    const preferences = await NotificationPreferences.findOne({
      user: new Types.ObjectId(userId),
    });

    if (preferences) {
      if (preferences.frequency === 'muted') {
        return null;
      }

      if (data.type === 'lead' && preferences.categories?.leads === false) {
        return null;
      }

      if (data.type === 'property_update' && preferences.categories?.propertyAlerts === false) {
        return null;
      }

      if (data.type === 'auction' && preferences.categories?.auctionUpdates === false) {
        return null;
      }

      if (data.type === 'system' && preferences.categories?.marketing === false) {
        return null;
      }
    }

    const notification = await Notification.create({
      user: new Types.ObjectId(userId),
      title: data.title,
      message: data.message,
      type: data.type,
      link: data.link,
    });

    // Send real-time notification via Socket.IO
    emitUserNotification(userId, {
      id: notification._id.toString(),
      title: notification.title,
      message: notification.message,
      type: notification.type,
      link: notification.link,
      createdAt: notification.createdAt,
    });

    // Send FCM push notification (async, fire-and-forget)
    if (!preferences || preferences.channels?.push !== false) {
      User.findById(userId)
        .select('deviceTokens preferences')
        .lean()
        .then((user) => {
          if (user && user.preferences?.notifications !== false && user.deviceTokens?.length) {
            const tokens = user.deviceTokens.map((dt) => dt.token);
            FCMService.sendPushNotification({
              tokens,
              title: data.title,
              body: data.message,
              data: { type: data.type, notificationId: notification._id.toString() },
            });
          }
        })
        .catch(() => {});
    }

    return notification;
  }

  static async getNotifications(userId: string, queryParams?: Record<string, any>) {
    const { page, limit, skip } = parsePaginationParams(queryParams, 10, 50);
    const sort = buildDeterministicSort({ createdAt: -1 });
    const filter = { user: new Types.ObjectId(userId) };

    const [notifications, total] = await Promise.all([
      Notification.find(filter).sort(sort).skip(skip).limit(limit),
      Notification.countDocuments(filter),
    ]);

    const meta = buildPaginationMeta(page, limit, total);
    return { notifications, meta };
  }

  static async markAsRead(userId: string, notificationId?: string) {
    if (notificationId) {
      await Notification.updateOne(
        { _id: notificationId, user: userId },
        { $set: { isRead: true } }
      );
    } else {
      await Notification.updateMany({ user: userId }, { $set: { isRead: true } });
    }
  }

  static async registerPushToken(
    userId: string,
    token: string,
    platform: 'ios' | 'android' | 'web' = 'android'
  ) {
    await User.updateOne(
      { _id: userId },
      {
        $pull: { deviceTokens: { token } },
      }
    );
    await User.updateOne(
      { _id: userId },
      {
        $push: { deviceTokens: { token, platform, createdAt: new Date() } },
      }
    );
  }

  static async removePushToken(userId: string, token: string) {
    await User.updateOne(
      { _id: userId },
      {
        $pull: { deviceTokens: { token } },
      }
    );
  }

  static async cleanInvalidTokens(userId: string, invalidTokens: string[]) {
    if (invalidTokens?.length) {
      await User.updateOne(
        { _id: userId },
        {
          $pull: { deviceTokens: { token: { $in: invalidTokens } } },
        }
      );
    }
  }

  static async deleteNotification(userId: string, notificationId: string) {
    await Notification.deleteOne({ _id: notificationId, user: new Types.ObjectId(userId) });
    return { message: 'Notification deleted successfully' };
  }

  static async clearAllNotifications(userId: string) {
    await Notification.deleteMany({ user: new Types.ObjectId(userId) });
    return { message: 'All notifications cleared successfully' };
  }

  static async getPreferences(userId: string) {
    let preferences = await NotificationPreferences.findOne({
      user: new Types.ObjectId(userId),
    });

    if (!preferences) {
      preferences = await NotificationPreferences.create({
        user: new Types.ObjectId(userId),
        channels: {
          push: true,
          email: true,
          sms: true,
          whatsapp: false,
        },
        categories: {
          leads: true,
          propertyAlerts: true,
          auctionUpdates: true,
          marketing: false,
        },
        frequency: 'instant',
      });
    }

    return preferences;
  }

  static async updatePreferences(
    userId: string,
    input: {
      channels?: { push?: boolean; email?: boolean; sms?: boolean; whatsapp?: boolean };
      categories?: { leads?: boolean; propertyAlerts?: boolean; auctionUpdates?: boolean; marketing?: boolean };
      frequency?: 'instant' | 'daily' | 'weekly' | 'muted';
    }
  ) {
    let preferences = await NotificationPreferences.findOne({
      user: new Types.ObjectId(userId),
    });

    if (!preferences) {
      preferences = new NotificationPreferences({
        user: new Types.ObjectId(userId),
      });
    }

    if (input.channels) {
      preferences.channels = {
        ...preferences.channels,
        ...input.channels,
      };
    }

    if (input.categories) {
      preferences.categories = {
        ...preferences.categories,
        ...input.categories,
      };
    }

    if (input.frequency) {
      preferences.frequency = input.frequency;
    }

    await preferences.save();
    return preferences;
  }

  static async getUnreadCount(userId: string) {
    const unreadCount = await Notification.countDocuments({
      user: new Types.ObjectId(userId),
      isRead: false,
    });
    return { unreadCount };
  }
}
