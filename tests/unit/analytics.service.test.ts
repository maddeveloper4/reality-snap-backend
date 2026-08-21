import { HotspotsService } from '../../src/modules/analytics/hotspots.service';
import { ForecastService } from '../../src/modules/analytics/forecast.service';
import { Property } from '../../src/modules/property/property.model';
import { Lead } from '../../src/modules/lead/lead.model';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/lead/lead.model');

describe('Unit: Analytics Service (Hotspots & Forecast)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('HotspotsService.calculateIntensityScore', () => {
    it('should calculate demand score within 10 to 100 range', () => {
      const scoreZero = HotspotsService.calculateIntensityScore(0, 0, 0, 10, 100);
      expect(scoreZero).toBe(10); // minimum floor

      const scoreMax = HotspotsService.calculateIntensityScore(10, 100, 10, 10, 100);
      expect(scoreMax).toBe(100);

      const scoreMid = HotspotsService.calculateIntensityScore(5, 50, 5, 10, 100);
      expect(scoreMid).toBeGreaterThanOrEqual(10);
      expect(scoreMid).toBeLessThanOrEqual(100);
    });

    it('should handle zero max listings and zero max views without NaN', () => {
      const score = HotspotsService.calculateIntensityScore(5, 10, 2, 0, 0);
      expect(isNaN(score)).toBe(false);
      expect(score).toBeGreaterThanOrEqual(10);
    });
  });

  describe('HotspotsService.getHeatLevel', () => {
    it('should map scores to correct qualitative heat levels', () => {
      expect(HotspotsService.getHeatLevel(85)).toBe('high');
      expect(HotspotsService.getHeatLevel(75)).toBe('high');
      expect(HotspotsService.getHeatLevel(60)).toBe('medium');
      expect(HotspotsService.getHeatLevel(50)).toBe('medium');
      expect(HotspotsService.getHeatLevel(35)).toBe('emerging');
      expect(HotspotsService.getHeatLevel(25)).toBe('emerging');
      expect(HotspotsService.getHeatLevel(15)).toBe('moderate');
    });
  });

  describe('HotspotsService.getLocalityHotspots', () => {
    it('should return empty result if no listings found', async () => {
      (Property.aggregate as jest.Mock).mockResolvedValueOnce([]);

      const result = await HotspotsService.getLocalityHotspots('Hyderabad');

      expect(result.totalLocalities).toBe(0);
      expect(result.hotspots).toEqual([]);
      expect(result.geoJson.features).toEqual([]);
    });

    it('should aggregate and calculate centroid and demand scores for localities', async () => {
      const mockAggData = [
        {
          _id: { locality: 'Gachibowli', city: 'Hyderabad' },
          totalListings: 15,
          totalViews: 450,
          avgPrice: 12000000,
          minPrice: 6000000,
          maxPrice: 25000000,
          avgAreaSqFt: 1800,
          coordinatesList: [
            [78.35, 17.44],
            [78.36, 17.45],
          ],
        },
        {
          _id: { locality: 'Madhapur', city: 'Hyderabad' },
          totalListings: 8,
          totalViews: 200,
          avgPrice: 9500000,
          minPrice: 5000000,
          maxPrice: 18000000,
          avgAreaSqFt: 1400,
          coordinatesList: [[78.38, 17.45]],
        },
      ];

      (Property.aggregate as jest.Mock).mockResolvedValueOnce(mockAggData);

      const result = await HotspotsService.getLocalityHotspots('Hyderabad', 10);

      expect(result.totalLocalities).toBe(2);
      expect(result.hotspots.length).toBe(2);
      expect(result.hotspots[0].locality).toBe('Gachibowli');
      expect(result.hotspots[0].centroid).toEqual([78.355, 17.445]);
      expect(result.hotspots[0].demandIntensityScore).toBeGreaterThanOrEqual(10);
      expect(result.geoJson.features.length).toBe(2);
      expect(result.geoJson.features[0].type).toBe('Feature');
      expect(result.geoJson.features[0].properties.locality).toBe('Gachibowli');
    });
  });

  describe('ForecastService.getLocalityForecast', () => {
    it('should compute projections using default baseline when locality has no listings', async () => {
      const mockFind = {
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
      };
      (Property.find as jest.Mock).mockReturnValue(mockFind);

      const result = await ForecastService.getLocalityForecast('NewLocality', 'Hyderabad');

      expect(result.locality).toBe('NewLocality');
      expect(result.city).toBe('Hyderabad');
      expect(result.currentMarket.totalListings).toBe(0);
      expect(result.metrics.confidenceScore).toBe('moderate');
      expect(result.projections.length).toBe(3);
      expect(result.projections[0].period).toBe('1_year');
      expect(result.projections[1].period).toBe('3_year');
      expect(result.projections[2].period).toBe('5_year');
    });

    it('should compute real projections from found properties and lead count', async () => {
      const mockProps = [
        { _id: 'prop1', price: 10000000, features: { areaSqFt: 2000 }, address: { city: 'Hyderabad' } },
        { _id: 'prop2', price: 12000000, features: { areaSqFt: 2400 }, address: { city: 'Hyderabad' } },
        { _id: 'prop3', price: 14000000, features: { areaSqFt: 2800 }, address: { city: 'Hyderabad' } },
        { _id: 'prop4', price: 16000000, features: { areaSqFt: 3200 }, address: { city: 'Hyderabad' } },
        { _id: 'prop5', price: 18000000, features: { areaSqFt: 3600 }, address: { city: 'Hyderabad' } },
      ];

      const mockFind = {
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockProps),
      };
      (Property.find as jest.Mock).mockReturnValue(mockFind);
      (Lead.countDocuments as jest.Mock).mockResolvedValue(15);

      const result = await ForecastService.getLocalityForecast('Banjara Hills', 'Hyderabad');

      expect(result.locality).toBe('Banjara Hills');
      expect(result.currentMarket.totalListings).toBe(5);
      expect(result.currentMarket.avgPrice).toBe(14000000);
      expect(result.metrics.confidenceScore).toBe('high');
      expect(result.metrics.annualCagrPercent).toBeGreaterThan(0);
      expect(result.projections[0].projectedAvgPrice).toBeGreaterThan(result.currentMarket.avgPrice);
      expect(result.projections[2].projectedAvgPrice).toBeGreaterThan(result.projections[0].projectedAvgPrice);
    });
  });
});
