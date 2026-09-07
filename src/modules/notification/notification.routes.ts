import { Router } from 'express';
import {
  getNotificationsController,
  markReadController,
  registerPushTokenController,
  removePushTokenController,
  deleteNotificationController,
  clearAllNotificationsController,
  getNotificationPreferencesController,
  updateNotificationPreferencesController,
  getUnreadCountController,
} from './notification.controller';
import { authenticate, validateRequest } from '../../middlewares';
import { updateNotificationPreferencesSchema, getNotificationsSchema } from './notification.validator';

const router = Router();

router.use(authenticate);

router.get('/unread-count', getUnreadCountController);
router.get('/preferences', getNotificationPreferencesController);
router.put(
  '/preferences',
  validateRequest({ body: updateNotificationPreferencesSchema }),
  updateNotificationPreferencesController
);
router.patch(
  '/preferences',
  validateRequest({ body: updateNotificationPreferencesSchema }),
  updateNotificationPreferencesController
);

router.post('/push-token', registerPushTokenController);
router.post('/fcm-token', registerPushTokenController);
router.delete('/push-token', removePushTokenController);

router.get('/', validateRequest({ query: getNotificationsSchema }), getNotificationsController);
router.patch('/read-all', markReadController);
router.put('/read-all', markReadController);
router.patch('/:id/read', markReadController);
router.put('/:id/read', markReadController);
router.delete('/clear-all', clearAllNotificationsController);
router.delete('/:id', deleteNotificationController);

export const notificationRoutes = router;

