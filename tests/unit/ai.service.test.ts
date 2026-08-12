import { AIService } from '../../src/modules/ai/ai.service';
import { Property } from '../../src/modules/property/property.model';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/utils/cache.service', () => ({
  cacheRemember: jest.fn((key: string, ttl: number, loader: () => Promise<any>) => loader()),
}));

describe('Unit: AIService', () => {
  const dummyProperty = {
    _id: '507f1f77bcf86cd799439011',
    title: 'Luxury 3 BHK Flat in Gachibowli',
    propertyType: 'apartment',
    propertySubType: 'residential',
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
      expect(trends.historicalTrends.length).toBeGreaterThan(0);
    });
  });

  describe('generateDescription', () => {
    it('should generate property copy and highlights', async () => {
      const copy = await AIService.generateDescription({
        title: '3BHK Gachibowli Flat',
        propertyType: 'apartment',
        locality: 'Gachibowli',
        city: 'Hyderabad',
        bedrooms: 3,
      });
      expect(copy.title).toBe('3BHK Gachibowli Flat');
      expect(copy.description).toBeDefined();
      expect(copy.highlights.length).toBeGreaterThan(0);
    });
  });

  describe('chatWithAssistant', () => {
    it('should provide real estate assistant reply and suggestions', async () => {
      const res = await AIService.chatWithAssistant('What are the best investment areas in Hyderabad?');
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
});
