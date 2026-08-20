import { Router } from 'express';
import {
  getInvestmentScoreController,
  getGrowthPredictionController,
  getLegalAnalysisController,
  getVastuAnalysisController,
  getRentalForecastController,
  getNegotiationInsightsController,
  getNeighborhoodScoreController,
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
  negotiationInsightsSchema,
  neighborhoodScoreSchema,
} from './ai.validator';

const router = Router();

// Property-specific AI analysis
router.get('/investment-score/:propertyId', getInvestmentScoreController);
router.get('/growth-prediction/:propertyId', getGrowthPredictionController);
router.get('/legal-analysis/:propertyId', getLegalAnalysisController);
router.get('/vastu-analysis/:propertyId', getVastuAnalysisController);
router.get('/rental-forecast/:propertyId', getRentalForecastController);
router.get('/neighborhood-score/:propertyId', getNeighborhoodScoreController);

// Locality / Micro-Market Analysis
router.get(
  '/neighborhood-score',
  validateRequest({ query: neighborhoodScoreSchema }),
  getNeighborhoodScoreController
);
router.post(
  '/neighborhood-score',
  validateRequest({ body: neighborhoodScoreSchema }),
  getNeighborhoodScoreController
);

// Smart Negotiation & Deal Valuation
router.post(
  '/negotiation-insights',
  validateRequest({ body: negotiationInsightsSchema }),
  getNegotiationInsightsController
);

// Project Level AI Report
router.get('/project-report/:id', getProjectReportController);

// Valuation & Market Dynamics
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

// Content & Copywriting
router.post(
  '/generate-description',
  validateRequest({ body: generateDescriptionSchema }),
  generateDescriptionController
);

// Conversational AI Assistant
router.post(
  '/chat',
  validateRequest({ body: chatAssistantSchema }),
  chatAssistantController
);

// Smart Recommendations
router.get('/recommendations', getRecommendationsController);
router.post(
  '/recommendations',
  validateRequest({ body: recommendationsSchema }),
  getRecommendationsController
);

// Virtual Staging with AI
router.post(
  '/staging/:propertyId?',
  authenticate,
  validateRequest({ body: generateStagingSchema }),
  generateStagingController
);

// Financial / Loan Calculations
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
