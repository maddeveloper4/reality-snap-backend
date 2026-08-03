const router = require('express').Router();
const {
  getProperties, getProperty, createProperty, updateProperty, deleteProperty,
  getNearbyProperties, getMapProperties, saveProperty, getSavedProperties,
  compareProperties, getMyListings, getListingAnalytics, updateListingStatus,
  upgradeListing, reportProperty, getFeaturedProperties, getLocalityStats,
} = require('../controllers/propertyController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, getProperties);
router.get('/featured', getFeaturedProperties);
router.get('/nearby', getNearbyProperties);
router.get('/map', getMapProperties);
router.get('/compare', compareProperties);
router.get('/locality-stats', getLocalityStats);
router.get('/my-listings', protect, getMyListings);
router.get('/saved', protect, getSavedProperties);
router.get('/:id', optionalAuth, getProperty);
router.post('/', protect, authorize('agent', 'owner', 'admin'), createProperty);
router.put('/:id', protect, updateProperty);
router.delete('/:id', protect, deleteProperty);
router.post('/:id/save', protect, saveProperty);
router.get('/:id/analytics', protect, getListingAnalytics);
router.put('/:id/status', protect, updateListingStatus);
router.put('/:id/upgrade', protect, upgradeListing);
router.post('/:id/report', protect, reportProperty);

module.exports = router;
