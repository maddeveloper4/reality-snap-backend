const router = require('express').Router();
const { getBuilders, getBuilder, createBuilder, updateBuilder, deleteBuilder, getBuilderProjects, getMyBuilderProfile } = require('../controllers/builderController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getBuilders);
router.get('/my-profile', protect, getMyBuilderProfile);
router.get('/:id', getBuilder);
router.get('/:id/projects', getBuilderProjects);
router.post('/', protect, authorize('builder', 'admin'), createBuilder);
router.put('/:id', protect, updateBuilder);
router.delete('/:id', protect, deleteBuilder);

module.exports = router;
