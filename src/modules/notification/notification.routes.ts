import { Router } from 'express';
import { getNotificationsController, markReadController } from './notification.controller';
import { authenticate } from '../../middlewares';

const router = Router();

router.use(authenticate);

router.get('/', getNotificationsController);
router.patch('/read-all', markReadController);
router.patch('/:id/read', markReadController);

export const notificationRoutes = router;
