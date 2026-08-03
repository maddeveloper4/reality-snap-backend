const router = require('express').Router();
const { createOrder, verifyPayment, getMySubscription, getPaymentHistory, requestRefund, getPlans, webhookHandler } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.get('/plans', getPlans);
router.post('/webhook', webhookHandler);
router.use(protect);
router.post('/create-order', createOrder);
router.post('/verify', verifyPayment);
router.get('/my-subscription', getMySubscription);
router.get('/history', getPaymentHistory);
router.post('/refund', requestRefund);

module.exports = router;
