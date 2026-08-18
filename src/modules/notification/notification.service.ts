import { Notification, NotificationType } from './notification.model';
import { Types } from 'mongoose';
import { emitUserNotification } from '../../socket';
import { User } from '../user/user.model';
import { FCMService } from '../../services/fcm.service';

export class NotificationService {
  static async createNotification(
    userId: string,
    data: { title: string; message: string; type: NotificationType }
  ) {
    const notification = await Notification.create({
      user: new Types.ObjectId(userId),
      title: data.title,
      message: data.message,
      type: data.type,
      isRead: false,
    });

    emitUserNotification(userId, notification);

    // Trigger FCM Push dispatch if user has registered device tokens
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

    return notification;
  }

  static async getNotifications(userId: string) {
    const notifications = await Notification.find({ user: new Types.ObjectId(userId) }).sort({
      createdAt: -1,
    });
    return notifications;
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
  }
}



