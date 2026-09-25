import { Router } from 'express';
import {
  getInvestmentScoreController,
  getGrowthPredictionController,
  getLegalAnalysisController,
  getVastuAnalysisController,
  getVastuAnalysisStandaloneController,
  getRentalForecastController,
  getRentalForecastStandaloneController,
  getNegotiationInsightsController,
  getNegotiationInsightsByPropertyController,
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
import { authenticate, optionalAuth, aiRateLimiter, validateRequest, uploadImageMemory } from '../../middlewares';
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
  vastuAnalysisSchema,
  rentalForecastSchema,
} from './ai.validator';

const router = Router();

// Property-specific AI analysis (Generative / LLM secured)
router.get('/investment-score/:propertyId', getInvestmentScoreController);
router.get('/growth-prediction/:propertyId', optionalAuth, aiRateLimiter, getGrowthPredictionController);
router.get('/legal-analysis/:propertyId', authenticate, aiRateLimiter, getLegalAnalysisController);
router.get('/vastu-analysis/:propertyId', optionalAuth, aiRateLimiter, getVastuAnalysisController);
router.post(
  '/vastu-analysis',
  optionalAuth,
  aiRateLimiter,
  validateRequest({ body: vastuAnalysisSchema }),
  getVastuAnalysisStandaloneController
);
router.get('/rental-forecast/:propertyId', optionalAuth, aiRateLimiter, getRentalForecastController);
router.post(
  '/rental-forecast',
  optionalAuth,
  aiRateLimiter,
  validateRequest({ body: rentalForecastSchema }),
  getRentalForecastStandaloneController
);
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

// Smart Negotiation & Deal Valuation (LLM secured)
router.get(
  '/negotiation-insights/:propertyId',
  authenticate,
  aiRateLimiter,
  getNegotiationInsightsByPropertyController
);
router.post(
  '/negotiation-insights',
  authenticate,
  aiRateLimiter,
  validateRequest({ body: negotiationInsightsSchema }),
  getNegotiationInsightsController
);

// Project Level AI Report (LLM secured)
router.get('/project-report/:id', authenticate, aiRateLimiter, getProjectReportController);

// Valuation & Market Dynamics (LLM secured)
router.post(
  '/valuation',
  authenticate,
  aiRateLimiter,
  validateRequest({ body: valuationSchema }),
  getValuationController
);

router.get(
  '/market-trends',
  validateRequest({ query: marketTrendsSchema }),
  getMarketTrendsController
);

// Content & Copywriting (LLM secured)
router.post(
  '/generate-description',
  authenticate,
  aiRateLimiter,
  validateRequest({ body: generateDescriptionSchema }),
  generateDescriptionController
);

// Conversational AI Assistant (LLM secured)
router.post(
  '/chat',
  authenticate,
  aiRateLimiter,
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
  aiRateLimiter,
  uploadImageMemory.single('image'),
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
