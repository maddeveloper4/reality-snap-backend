import { Router } from 'express';
import {
  getNotificationsController,
  markReadController,
  registerPushTokenController,
  removePushTokenController,
  deleteNotificationController,
} from './notification.controller';
import { authenticate } from '../../middlewares';

const router = Router();

router.use(authenticate);

router.get('/', getNotificationsController);
router.patch('/read-all', markReadController);
router.put('/read-all', markReadController);
router.patch('/:id/read', markReadController);
router.put('/:id/read', markReadController);
router.delete('/:id', deleteNotificationController);

router.post('/push-token', registerPushTokenController);
router.post('/fcm-token', registerPushTokenController);
router.delete('/push-token', removePushTokenController);

export const notificationRoutes = router;

