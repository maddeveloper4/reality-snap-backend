import { Router } from 'express';
import {
  getNotificationsController,
  markReadController,
  registerPushTokenController,
  removePushTokenController,
} from './notification.controller';
import { authenticate } from '../../middlewares';

const router = Router();

router.use(authenticate);

router.get('/', getNotificationsController);
router.patch('/read-all', markReadController);
router.patch('/:id/read', markReadController);
router.post('/push-token', registerPushTokenController);
router.delete('/push-token', removePushTokenController);

export const notificationRoutes = router;
