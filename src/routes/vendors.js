const router = require('express').Router();
const { getVendors, getVendor, createVendor, updateVendor, deleteVendor, getVendorsByCategory, getVendorCategories, getMyVendorProfile, getMyVendorListings, requestQuote } = require('../controllers/vendorController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getVendors);
router.get('/categories', getVendorCategories);
router.get('/my-profile', protect, getMyVendorProfile);
router.get('/my-listings', protect, getMyVendorListings);
router.get('/category/:category', getVendorsByCategory);
router.get('/:id', getVendor);
router.post('/', protect, createVendor);
router.put('/:id', protect, updateVendor);
router.delete('/:id', protect, deleteVendor);
router.post('/:id/quote', protect, requestQuote);

module.exports = router;
