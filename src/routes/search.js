const router = require('express').Router();
const { globalSearch, searchProperties, getAutocompleteSuggestions } = require('../controllers/searchController');

router.get('/', globalSearch);
router.get('/properties', searchProperties);
router.get('/autocomplete', getAutocompleteSuggestions);

module.exports = router;
