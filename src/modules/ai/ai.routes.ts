import { Router } from 'express';
import {
  getInvestmentScoreController,
  getGrowthPredictionController,
  getLegalAnalysisController,
  generateStagingController,
  getEMICalculatorController,
  getAffordabilityController,
  getValuationController,
  getMarketTrendsController,
  generateDescriptionController,
  chatAssistantController,
  getRecommendationsController,
  getProjectReportController,
} from './ai.controller';
import { authenticate, validateRequest } from '../../middlewares';
import {
  generateStagingSchema,
  emiCalculationSchema,
  affordabilitySchema,
  valuationSchema,
  marketTrendsSchema,
  generateDescriptionSchema,
  chatAssistantSchema,
  recommendationsSchema,
} from './ai.validator';

const router = Router();

router.get('/investment-score/:propertyId', getInvestmentScoreController);
router.get('/growth-prediction/:propertyId', getGrowthPredictionController);
router.get('/legal-analysis/:propertyId', getLegalAnalysisController);
router.get('/project-report/:id', getProjectReportController);

router.post(
  '/valuation',
  validateRequest({ body: valuationSchema }),
  getValuationController
);

router.get(
  '/market-trends',
  validateRequest({ query: marketTrendsSchema }),
  getMarketTrendsController
);

router.post(
  '/generate-description',
  validateRequest({ body: generateDescriptionSchema }),
  generateDescriptionController
);

router.post(
  '/chat',
  validateRequest({ body: chatAssistantSchema }),
  chatAssistantController
);

router.get(
  '/recommendations',
  getRecommendationsController
);

router.post(
  '/recommendations',
  validateRequest({ body: recommendationsSchema }),
  getRecommendationsController
);

router.post(
  '/staging/:propertyId?',
  authenticate,
  validateRequest({ body: generateStagingSchema }),
  generateStagingController
);

router.get(
  '/emi-calculator',
  validateRequest({ query: emiCalculationSchema }),
  getEMICalculatorController
);

router.get(
  '/affordability',
  validateRequest({ query: affordabilitySchema }),
  getAffordabilityController
);

export const aiRoutes = router;

