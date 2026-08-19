import { HotspotsService } from '../../src/modules/analytics/hotspots.service';

describe('Unit: Locality Hotspots & Heatmap Analytics Utility', () => {
  describe('Demand Intensity Score Calculations', () => {
    it('should assign a high intensity score for high listing and view counts', () => {
      const score = HotspotsService.calculateIntensityScore(50, 2000, 15, 50, 2000);
      expect(score).toBeGreaterThanOrEqual(80);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should assign a moderate score for low traffic localities', () => {
      const score = HotspotsService.calculateIntensityScore(2, 50, 0, 50, 2000);
      expect(score).toBeLessThan(35);
      expect(score).toBeGreaterThanOrEqual(10);
    });

    it('should handle zero max counts gracefully without dividing by zero', () => {
      const score = HotspotsService.calculateIntensityScore(0, 0, 0, 0, 0);
      expect(score).toBe(10); // Base minimum floor
    });
  });

  describe('Heat Level Threshold Categorization', () => {
    it('should categorize scores >= 75 as high', () => {
      expect(HotspotsService.getHeatLevel(85)).toBe('high');
      expect(HotspotsService.getHeatLevel(75)).toBe('high');
    });

    it('should categorize scores between 50 and 74 as medium', () => {
      expect(HotspotsService.getHeatLevel(65)).toBe('medium');
      expect(HotspotsService.getHeatLevel(50)).toBe('medium');
    });

    it('should categorize scores between 25 and 49 as emerging', () => {
      expect(HotspotsService.getHeatLevel(35)).toBe('emerging');
      expect(HotspotsService.getHeatLevel(25)).toBe('emerging');
    });

    it('should categorize scores < 25 as moderate', () => {
      expect(HotspotsService.getHeatLevel(20)).toBe('moderate');
      expect(HotspotsService.getHeatLevel(10)).toBe('moderate');
    });
  });
});
