const router = require('express').Router();
const { register, login, logout, getMe, verifyEmail, sendPhoneOTP, verifyPhone, forgotPassword, resetPassword, refreshToken, updateProfile, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.post('/verify-email', protect, verifyEmail);
router.post('/send-phone-otp', protect, sendPhoneOTP);
router.post('/verify-phone', protect, verifyPhone);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/refresh-token', refreshToken);
router.put('/update-profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);

module.exports = router;
