import { Request, Response } from 'express';
import { NotificationService } from './notification.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const getNotificationsController = asyncHandler(async (req: Request, res: Response) => {
  const { notifications, meta } = await NotificationService.getNotifications(req.user!.id, req.query);
  return sendSuccess(res, 200, 'Notifications retrieved', notifications, meta);
});

export const markReadController = asyncHandler(async (req: Request, res: Response) => {
  await NotificationService.markAsRead(req.user!.id, req.params.id);
  return sendSuccess(res, 200, 'Notifications marked as read');
});

export const registerPushTokenController = asyncHandler(async (req: Request, res: Response) => {
  const token = req.body?.token || req.query?.token;
  const platform = req.body?.platform || req.query?.platform || 'android';
  if (!token) {
    return sendSuccess(res, 400, 'Push token is required');
  }
  await NotificationService.registerPushToken(req.user!.id, token as string, platform as any);
  return sendSuccess(res, 200, 'Push token registered successfully');
});

export const removePushTokenController = asyncHandler(async (req: Request, res: Response) => {
  const token = req.body?.token || req.query?.token;
  if (!token) {
    return sendSuccess(res, 400, 'Push token is required');
  }
  await NotificationService.removePushToken(req.user!.id, token as string);
  return sendSuccess(res, 200, 'Push token removed successfully');
});

export const deleteNotificationController = asyncHandler(async (req: Request, res: Response) => {
  await NotificationService.deleteNotification(req.user!.id, req.params.id);
  return sendSuccess(res, 200, 'Notification deleted successfully');
});

export const clearAllNotificationsController = asyncHandler(async (req: Request, res: Response) => {
  await NotificationService.clearAllNotifications(req.user!.id);
  return sendSuccess(res, 200, 'All notifications cleared successfully');
});

export const getNotificationPreferencesController = asyncHandler(async (req: Request, res: Response) => {
  const preferences = await NotificationService.getPreferences(req.user!.id);
  return sendSuccess(res, 200, 'Notification preferences retrieved', preferences);
});

export const updateNotificationPreferencesController = asyncHandler(async (req: Request, res: Response) => {
  const preferences = await NotificationService.updatePreferences(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Notification preferences updated successfully', preferences);
});

export const getUnreadCountController = asyncHandler(async (req: Request, res: Response) => {
  const result = await NotificationService.getUnreadCount(req.user!.id);
  return sendSuccess(res, 200, 'Unread notification count retrieved', result);
});

