import {
  calculatePolygonAreaSqm,
  calculateParcelMetrics,
  validateClosedPolygonRing,
} from '../../src/utils/geo-polygon.util';

describe('Unit: Geospatial Polygon & Area Calculation Utility', () => {
  // Test rectangular plot in Kokapet, Hyderabad (~100m x 100m = ~10,000 sqm)
  // [lng, lat]
  const sampleKokapetPlot: number[][] = [
    [78.3300, 17.4000],
    [78.33094, 17.4000], // ~100m east
    [78.33094, 17.4009], // ~100m north
    [78.3300, 17.4009],  // ~100m west
    [78.3300, 17.4000],  // Closing point
  ];

  describe('Polygon Ring Closure & Validation', () => {
    it('should approve valid closed 5-point polygon ring', () => {
      const result = validateClosedPolygonRing(sampleKokapetPlot);
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject unclosed polygon ring (first coordinate != last coordinate)', () => {
      const unclosed = [
        [78.3300, 17.4000],
        [78.33094, 17.4000],
        [78.33094, 17.4009],
        [78.3300, 17.4009], // Missing closing point
      ];
      const result = validateClosedPolygonRing(unclosed);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('First and last coordinates of a GeoJSON polygon ring must be identical');
    });

    it('should reject polygon with fewer than 4 points', () => {
      const tooFew = [
        [78.3300, 17.4000],
        [78.3310, 17.4000],
        [78.3300, 17.4000],
      ];
      const result = validateClosedPolygonRing(tooFew);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('at least 4 coordinate points');
    });

    it('should reject out-of-bounds coordinates', () => {
      const outOfBounds = [
        [195.0, 17.4000], // Longitude > 180
        [78.33094, 17.4000],
        [78.33094, 17.4009],
        [78.3300, 17.4009],
        [195.0, 17.4000],
      ];
      const result = validateClosedPolygonRing(outOfBounds);
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('out of valid bounds');
    });
  });

  describe('Geodesic Area Calculation & Conversions', () => {
    it('should accurately calculate surface area in square meters for a known plot', () => {
      const areaSqm = calculatePolygonAreaSqm(sampleKokapetPlot);
      // Expected ~10,000 sqm +/- 5% due to spherical earth projection
      expect(areaSqm).toBeGreaterThan(9500);
      expect(areaSqm).toBeLessThan(10500);
    });

    it('should compute comprehensive parcel metrics (sqm, sqft, sqYards, acres)', () => {
      const metrics = calculateParcelMetrics(sampleKokapetPlot);
      expect(metrics.sqm).toBeGreaterThan(9500);
      expect(metrics.sqft).toBeCloseTo(metrics.sqm * 10.7639, 0);
      expect(metrics.sqYards).toBeCloseTo(metrics.sqft / 9, 0);
      expect(metrics.acres).toBeCloseTo(metrics.sqm / 4046.86, 2);
    });

    it('should support full 3D GeoJSON Polygon coordinates array [[[lng, lat], ...]]', () => {
      const geoJsonPolygon = [sampleKokapetPlot];
      const metrics = calculateParcelMetrics(geoJsonPolygon);
      expect(metrics.sqm).toBeGreaterThan(9500);
      expect(metrics.sqft).toBeGreaterThan(100000);
    });

    it('should return 0 area for empty or invalid input', () => {
      expect(calculatePolygonAreaSqm([])).toBe(0);
      expect(calculatePolygonAreaSqm([[0, 0], [1, 1]])).toBe(0);
    });
  });
});
