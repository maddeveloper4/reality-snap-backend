const router = require('express').Router();
const { getNotifications, markAsRead, markAllAsRead, deleteNotification, registerFCMToken } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getNotifications);
router.put('/:id/read', markAsRead);
router.put('/read-all', markAllAsRead);
router.delete('/:id', deleteNotification);
router.post('/fcm-token', registerFCMToken);

module.exports = router;
