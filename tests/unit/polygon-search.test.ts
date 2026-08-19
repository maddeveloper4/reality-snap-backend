import { normalizePolygonCoordinates } from '../../src/utils/geo-polygon.util';

describe('Unit: Polygon Normalization & Validation Utility', () => {
  describe('Input Format Parsing', () => {
    it('should parse and normalize a 2D closed polygon ring', () => {
      const ring2D = [
        [78.3305, 17.4005],
        [78.3405, 17.4005],
        [78.3405, 17.4105],
        [78.3305, 17.4105],
        [78.3305, 17.4005],
      ];
      const res = normalizePolygonCoordinates(ring2D);
      expect(res.isValid).toBe(true);
      expect(res.coordinates).toBeDefined();
      expect(res.coordinates![0]).toHaveLength(5);
    });

    it('should auto-close a 2D unclosed polygon ring (>= 3 points)', () => {
      const unclosedRing = [
        [78.3305, 17.4005],
        [78.3405, 17.4005],
        [78.3405, 17.4105],
        [78.3305, 17.4105],
      ];
      const res = normalizePolygonCoordinates(unclosedRing);
      expect(res.isValid).toBe(true);
      expect(res.coordinates![0]).toHaveLength(5);
      expect(res.coordinates![0][4]).toEqual(res.coordinates![0][0]);
    });

    it('should parse a GeoJSON Polygon object', () => {
      const geoJsonObject = {
        type: 'Polygon',
        coordinates: [
          [
            [78.3305, 17.4005],
            [78.3405, 17.4005],
            [78.3405, 17.4105],
            [78.3305, 17.4105],
            [78.3305, 17.4005],
          ],
        ],
      };
      const res = normalizePolygonCoordinates(geoJsonObject);
      expect(res.isValid).toBe(true);
      expect(res.coordinates).toEqual(geoJsonObject.coordinates);
    });

    it('should parse a JSON-stringified polygon array', () => {
      const jsonString = JSON.stringify([
        [78.3305, 17.4005],
        [78.3405, 17.4005],
        [78.3405, 17.4105],
        [78.3305, 17.4005],
      ]);
      const res = normalizePolygonCoordinates(jsonString);
      expect(res.isValid).toBe(true);
      expect(res.coordinates![0]).toHaveLength(4);
    });
  });

  describe('Validation & Error Handling', () => {
    it('should reject polygon with fewer than 3 vertices', () => {
      const invalid = [
        [78.3305, 17.4005],
        [78.3405, 17.4005],
      ];
      const res = normalizePolygonCoordinates(invalid);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/at least 3 vertices/i);
    });

    it('should reject invalid JSON string', () => {
      const res = normalizePolygonCoordinates('{ invalid json');
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/could not be parsed/i);
    });

    it('should reject coordinates out of latitude/longitude bounds', () => {
      const outOfBounds = [
        [200.0, 17.4005],
        [78.3405, 17.4005],
        [78.3405, 17.4105],
        [200.0, 17.4005],
      ];
      const res = normalizePolygonCoordinates(outOfBounds);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/out of valid bounds/i);
    });
  });
});
