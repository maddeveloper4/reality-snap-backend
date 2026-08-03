const router = require('express').Router();
const { compareProperties } = require('../controllers/propertyController');

router.get('/', compareProperties);

module.exports = router;
