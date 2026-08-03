const router = require('express').Router();
const { getProjects, getProject, createProject, updateProject, deleteProject, requestSiteVisit, getProjectStats, getComparableProjects, getMyProjects } = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getProjects);
router.get('/stats', getProjectStats);
router.get('/my-projects', protect, getMyProjects);
router.get('/:id', getProject);
router.get('/:id/comparable', getComparableProjects);
router.post('/', protect, authorize('builder', 'admin'), createProject);
router.put('/:id', protect, authorize('builder', 'admin'), updateProject);
router.delete('/:id', protect, authorize('builder', 'admin'), deleteProject);
router.post('/:id/site-visit', protect, requestSiteVisit);

module.exports = router;
