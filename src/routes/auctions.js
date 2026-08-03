const router = require('express').Router();
const { getAuctions, getAuction, createAuction, updateAuction, deleteAuction, inquireAuction, getUpcomingAuctions } = require('../controllers/auctionController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getAuctions);
router.get('/upcoming', getUpcomingAuctions);
router.get('/:id', getAuction);
router.post('/', protect, authorize('admin'), createAuction);
router.put('/:id', protect, authorize('admin'), updateAuction);
router.delete('/:id', protect, authorize('admin'), deleteAuction);
router.post('/:id/inquire', protect, inquireAuction);

module.exports = router;
