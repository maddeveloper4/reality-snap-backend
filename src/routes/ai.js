const router = require('express').Router();
const { getInvestmentScore, getGrowthPrediction, getLegalAnalysis, generateStaging, getRecommendations, getProjectReport, getEMICalculation, getAffordability } = require('../controllers/aiController');
const { protect, optionalAuth } = require('../middleware/auth');

router.get('/investment-score/:propertyId', getInvestmentScore);
router.get('/growth-prediction/:propertyId', getGrowthPrediction);
router.get('/legal-analysis/:propertyId', getLegalAnalysis);
router.post('/staging/:propertyId', protect, generateStaging);
router.get('/recommendations', protect, getRecommendations);
router.get('/project-report/:projectId', getProjectReport);
router.get('/emi-calculator', getEMICalculation);
router.get('/affordability', getAffordability);

module.exports = router;
