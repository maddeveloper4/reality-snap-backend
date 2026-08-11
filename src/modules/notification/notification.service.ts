import { Notification, NotificationType } from './notification.model';
import { Types } from 'mongoose';
import { emitUserNotification } from '../../socket';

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
}

