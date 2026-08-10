import { Notification } from './notification.model';
import { Types } from 'mongoose';

export class NotificationService {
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
