const router = require('express').Router();
const { createLead, getMyLeads, updateLeadStatus, exportLeads } = require('../controllers/leadController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/', createLead);
router.get('/my-leads', getMyLeads);
router.put('/:id/status', updateLeadStatus);
router.get('/export', exportLeads);

module.exports = router;
