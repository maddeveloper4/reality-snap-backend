import { AIService } from '../../src/modules/ai/ai.service';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/utils/cache.service', () => ({
  cacheRemember: jest.fn((key: string, ttl: number, loader: () => Promise<any>) => loader()),
}));

describe('Unit: AIService Comprehensive Test Suite', () => {
  const dummyProperty = {
    _id: '507f1f77bcf86cd799439011',
    title: 'Luxury 3 BHK Flat in Gachibowli',
    propertyType: 'apartment',
    propertySubType: 'residential',
    facing: 'East',
    address: {
      locality: 'Gachibowli',
      city: 'Hyderabad',
      state: 'Telangana',
    },
    price: 12000000,
    size: 1850,
    sizeUnit: 'sqft',
    pricePerSqFt: 6486,
    age: 2,
    possessionStatus: 'ready',
    reraNumber: 'P02400001234',
    features: {
      bedrooms: 3,
      bathrooms: 3,
      facing: 'East',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateInvestmentScore', () => {
    it('should calculate investment score heuristic', async () => {
      const score = await AIService.calculateInvestmentScore(dummyProperty);
      expect(score).toBeDefined();
      expect(score.overall).toBeGreaterThan(0);
      expect(score.details).toContain('Gachibowli');
    });
  });

  describe('generateGrowthPrediction', () => {
    it('should return 1, 3, 5 year growth prediction estimates', async () => {
      const prediction = await AIService.generateGrowthPrediction(dummyProperty);
      expect(prediction).toBeDefined();
      expect(prediction.oneYear.percentage).toBeGreaterThan(0);
      expect(prediction.drivers.length).toBeGreaterThan(0);
    });
  });

  describe('analyzeLegalRisks', () => {
    it('should analyze RERA and title risk', async () => {
      const legal = await AIService.analyzeLegalRisks(dummyProperty);
      expect(legal).toBeDefined();
      expect(legal.reraCompliant).toBe(true);
      expect(legal.titleRisk).toBe('low');
    });
  });

  describe('generateStagingImage', () => {
    it('should generate rich staging result with color palettes and furniture estimates', async () => {
      const staging = await AIService.generateStagingImage({
        roomDescription: 'Contemporary living room with floor to ceiling glass windows',
        roomType: 'living_room',
        style: 'contemporary_indian',
        furnishingLevel: 'fully_furnished',
      });

      expect(staging.url).toBeDefined();
      expect(staging.colorPalette.colors.length).toBeGreaterThan(0);
      expect(staging.suggestedFurniture.length).toBeGreaterThan(0);
      expect(staging.estimatedBudgetRange.min).toBeGreaterThan(0);
    });
  });

  describe('analyzeVastuCompliance', () => {
    it('should compute directional scores, quadrant analysis, and remedies for property', async () => {
      const vastu = await AIService.analyzeVastuCompliance(dummyProperty);

      expect(vastu.vastuScore).toBeGreaterThanOrEqual(80);
      expect(vastu.primaryFacing).toBe('East');
      expect(vastu.directionalScores.entrance).toBeDefined();
      expect(vastu.quadrantAnalysis.northEast).toBeDefined();
      expect(vastu.remedies.length).toBeGreaterThan(0);
    });

    it('should analyze standalone custom Vastu input with specific room directions', async () => {
      const customVastu = await AIService.analyzeVastuCompliance({
        primaryFacing: 'North-East',
        entranceDirection: 'North-East',
        kitchenDirection: 'South-East',
        masterBedroomDirection: 'South-West',
        poojaRoomDirection: 'North-East',
        locality: 'Financial District',
        city: 'Hyderabad',
      });

      expect(customVastu.vastuScore).toBeGreaterThanOrEqual(85);
      expect(customVastu.complianceStatus).toBe('Highly Auspicious');
      expect(customVastu.directionalScores.kitchen).toBeGreaterThan(80);
    });
  });

  describe('forecastRentalYield', () => {
    it('should project gross/net rental yield and 3-year cashflow projections', async () => {
      const forecast = await AIService.forecastRentalYield(dummyProperty);

      expect(forecast.grossRentalYieldPercentage).toBeGreaterThan(0);
      expect(forecast.netRentalYieldPercentage).toBeGreaterThan(0);
      expect(forecast.estimatedMonthlyRent).toBeGreaterThan(0);
      expect(forecast.threeYearCashflowForecast.length).toBe(3);
      expect(forecast.targetTenantProfile).toBeDefined();
      expect(forecast.monthlyMaintenanceEst).toBeGreaterThan(0);
    });

    it('should support standalone rental forecast input with furnishing adjustments', async () => {
      const forecast = await AIService.forecastRentalYield({
        price: 15000000,
        areaSqFt: 1800,
        locality: 'Gachibowli',
        city: 'Hyderabad',
        bedrooms: 3,
        furnishing: 'fully-furnished',
        propertyType: 'apartment',
      });

      expect(forecast.estimatedMonthlyRent).toBeGreaterThan(0);
      expect(forecast.grossRentalYieldPercentage).toBeGreaterThan(0);
      expect(forecast.threeYearCashflowForecast[0].projectedMonthlyRent).toBeGreaterThan(0);
    });
  });

  describe('analyzeNegotiationInsights', () => {
    it('should compute initial target offer, potential savings, and leverage tactics', async () => {
      const insights = await AIService.analyzeNegotiationInsights({
        listingPrice: 15000000,
        locality: 'Gachibowli',
        city: 'Hyderabad',
        daysOnMarket: 75,
        conditionRating: 4,
      });

      expect(insights.recommendedInitialOffer).toBeLessThan(15000000);
      expect(insights.potentialSavings).toBeGreaterThan(0);
      expect(insights.sellerMotivationIndex).toBe('Moderate');
      expect(insights.negotiationTactics.length).toBeGreaterThan(0);
      expect(insights.nonPriceConcessions.length).toBeGreaterThan(0);
    });

    it('should support property-bound negotiation resolution with DOM derivation', async () => {
      const insights = await AIService.analyzeNegotiationInsights(dummyProperty);

      expect(insights.recommendedInitialOffer).toBeLessThan(dummyProperty.price);
      expect(insights.targetClosingPrice).toBeDefined();
      expect(insights.maximumWalkawayPrice).toBeDefined();
    });
  });

  describe('getNeighborhoodScore', () => {
    it('should retrieve lifestyle, transit, and safety scores for locality', async () => {
      const score = await AIService.getNeighborhoodScore('Gachibowli', 'Hyderabad');

      expect(score.overallLifestyleScore).toBeGreaterThan(0);
      expect(score.safetyScore).toBeGreaterThan(0);
      expect(score.transitConnectivity).toBeGreaterThan(0);
      expect(score.commuteEstimates).toBeDefined();
      expect(score.keyHighlights.length).toBeGreaterThan(0);
    });

    it('should retrieve curated profile for Bangalore Whitefield locality', async () => {
      const score = await AIService.getNeighborhoodScore('Whitefield', 'Bangalore');

      expect(score.locality).toBe('Whitefield');
      expect(score.city).toBe('Bangalore');
      expect(score.commuteEstimates.toNearestMetro).toContain('Metro');
    });
  });

  describe('calculateEMI', () => {
    it('should accurately calculate monthly EMI and totals', () => {
      const res = AIService.calculateEMI(5000000, 8.5, 20);
      expect(res.monthlyEmi).toBeGreaterThan(0);
      expect(res.totalPayment).toBeGreaterThan(5000000);
      expect(res.tenureMonths).toBe(240);
    });
  });

  describe('calculateAffordability', () => {
    it('should calculate max property price based on 50% FOIR', () => {
      const res = AIService.calculateAffordability(150000, 10000, 2000000, 8.5, 20);
      expect(res.maxPropertyPrice).toBeGreaterThan(2000000);
      expect(res.maxEligibleLoan).toBeGreaterThan(0);
    });

    it('should return reduced eligibility if existing EMIs exceed 50% income', () => {
      const res = AIService.calculateAffordability(100000, 60000, 1000000);
      expect(res.maxEligibleLoan).toBe(0);
      expect(res.message).toContain('Existing EMIs exceed 50%');
    });
  });

  describe('calculateValuation', () => {
    it('should return estimated property valuation bounds', async () => {
      const val = await AIService.calculateValuation({
        locality: 'Gachibowli',
        city: 'Hyderabad',
        areaSqFt: 1500,
        bedrooms: 3,
        propertyType: 'apartment',
      });
      expect(val.estimatedPrice).toBeGreaterThan(0);
      expect(val.minEstimatedPrice).toBeLessThan(val.estimatedPrice);
      expect(val.maxEstimatedPrice).toBeGreaterThan(val.estimatedPrice);
    });
  });

  describe('getMarketTrends', () => {
    it('should return market trends for locality', async () => {
      const trends = await AIService.getMarketTrends('Gachibowli', 'Hyderabad');
      expect(trends.locality).toBe('Gachibowli');
      expect(trends.averagePricePerSqFt).toBeGreaterThan(0);
      expect(trends.priceChangeYoY).toBeGreaterThan(0);
    });
  });

  describe('generatePropertyDescription', () => {
    it('should generate property copy and highlights', async () => {
      const copy = await AIService.generatePropertyDescription({
        title: '3BHK Gachibowli Flat',
        propertyType: 'apartment',
        locality: 'Gachibowli',
        city: 'Hyderabad',
        bedrooms: 3,
      });
      expect(copy.description).toBeDefined();
      expect(copy.highlights.length).toBeGreaterThan(0);
    });
  });

  describe('chatAssistant', () => {
    it('should provide real estate assistant reply and suggestions', async () => {
      const res = await AIService.chatAssistant('What are the best investment areas in Hyderabad?');
      expect(res.reply).toBeDefined();
      expect(res.suggestions.length).toBeGreaterThan(0);
    });
  });

  describe('getRecommendations', () => {
    it('should return property recommendations matching criteria', async () => {
      (Property.find as jest.Mock).mockReturnValue({
        limit: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([dummyProperty]),
        }),
      });

      const res = await AIService.getRecommendations({
        city: 'Hyderabad',
        locality: 'Gachibowli',
        budget: 15000000,
      });

      expect(res.totalMatchCount).toBe(1);
      expect(res.recommendations[0].suitabilityScore).toBeGreaterThan(0);
      expect(res.recommendations[0].aiReasoning).toBeDefined();
    });
  });

  describe('getProjectReport', () => {
    it('should generate comprehensive project report', async () => {
      (Project.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: '607f1f77bcf86cd799439099',
          name: 'Prestige High Fields',
          projectType: 'residential',
          address: { locality: 'Financial District', city: 'Hyderabad' },
          reraNumber: 'P02400005678',
          builder: { name: 'Prestige Group', rating: 4.8, experienceYears: 25 },
        }),
      });

      const report = await AIService.getProjectReport('607f1f77bcf86cd799439099');
      expect(report.projectName).toBe('Prestige High Fields');
      expect(report.overallScore).toBeGreaterThan(8);
      expect(report.highlights.length).toBeGreaterThan(0);
    });
  });
});
