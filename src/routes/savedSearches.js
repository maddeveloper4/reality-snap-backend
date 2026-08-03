const router = require('express').Router();
const { getSavedSearches, createSavedSearch, updateSavedSearch, deleteSavedSearch } = require('../controllers/savedSearchController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getSavedSearches);
router.post('/', createSavedSearch);
router.put('/:id', updateSavedSearch);
router.delete('/:id', deleteSavedSearch);

module.exports = router;
