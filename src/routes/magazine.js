const router = require('express').Router();
const { getArticles, getArticle, createArticle, updateArticle, deleteArticle, getFeaturedArticles, getTrendingArticles, getCategories, shareArticle } = require('../controllers/magazineController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getArticles);
router.get('/featured', getFeaturedArticles);
router.get('/trending', getTrendingArticles);
router.get('/categories', getCategories);
router.get('/:id', getArticle);
router.post('/', protect, authorize('admin', 'content_manager'), createArticle);
router.put('/:id', protect, authorize('admin', 'content_manager'), updateArticle);
router.delete('/:id', protect, authorize('admin', 'content_manager'), deleteArticle);
router.post('/:id/share', shareArticle);

module.exports = router;
