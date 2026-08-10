import { Request, Response } from 'express';
import { NotificationService } from './notification.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const getNotificationsController = asyncHandler(async (req: Request, res: Response) => {
  const notifications = await NotificationService.getNotifications(req.user!.id);
  return sendSuccess(res, 200, 'Notifications retrieved', notifications);
});

export const markReadController = asyncHandler(async (req: Request, res: Response) => {
  await NotificationService.markAsRead(req.user!.id, req.params.id);
  return sendSuccess(res, 200, 'Notifications marked as read');
});
