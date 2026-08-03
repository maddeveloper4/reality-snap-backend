const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { uploadPropertyImages, uploadPropertyVideos, uploadDocuments, uploadProfileImages, uploadVendorPortfolio, uploadProjectMedia, uploadMagazineImages, uploadFloorPlans, uploadBrochures } = require('../config/s3');

const handleUpload = (uploader, fieldName, maxCount = 10) => [
  protect,
  uploader.array(fieldName, maxCount),
  (req, res) => {
    const files = req.files.map((f) => ({
      url: f.location || f.key,
      key: f.key,
      size: f.size,
      mimetype: f.mimetype,
    }));
    res.json({ success: true, data: files });
  },
];

router.post('/property-images', ...handleUpload(uploadPropertyImages, 'images', 20));
router.post('/property-videos', ...handleUpload(uploadPropertyVideos, 'videos', 5));
router.post('/documents', ...handleUpload(uploadDocuments, 'documents', 5));
router.post('/profile-image', ...handleUpload(uploadProfileImages, 'image', 1));
router.post('/vendor-portfolio', ...handleUpload(uploadVendorPortfolio, 'portfolio', 20));
router.post('/project-media', ...handleUpload(uploadProjectMedia, 'media', 30));
router.post('/magazine-images', ...handleUpload(uploadMagazineImages, 'images', 10));
router.post('/floor-plans', ...handleUpload(uploadFloorPlans, 'floorplans', 10));
router.post('/brochures', ...handleUpload(uploadBrochures, 'brochures', 5));

module.exports = router;
