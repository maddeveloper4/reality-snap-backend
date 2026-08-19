/**
 * Geospatial Polygon & Area Calculation Utility
 * Computes accurate geodesic surface area on the WGS84 Earth ellipsoid
 * directly from GeoJSON coordinate arrays without external GIS binary dependencies.
 */

const EARTH_RADIUS_METERS = 6378137.0; // WGS84 major radius

export interface ParcelAreaCalculation {
  sqm: number; // Square Meters
  sqft: number; // Square Feet
  sqYards: number; // Square Yards (common in Indian real estate)
  acres: number; // Acres
}

/**
 * Validates that a linear coordinate ring forms a valid closed GeoJSON polygon ring.
 * Requires at least 4 points (3 vertices + 1 closing point) where the first and last points are identical.
 */
export function validateClosedPolygonRing(coordinates: number[][]): {
  isValid: boolean;
  error?: string;
} {
  if (!Array.isArray(coordinates) || coordinates.length < 4) {
    return {
      isValid: false,
      error: 'A valid polygon ring requires at least 4 coordinate points (minimum 3 vertices + closing point).',
    };
  }

  for (const point of coordinates) {
    if (!Array.isArray(point) || point.length < 2) {
      return {
        isValid: false,
        error: 'Each coordinate point must be an array of [longitude, latitude].',
      };
    }

    const [lng, lat] = point;
    if (typeof lng !== 'number' || typeof lat !== 'number' || isNaN(lng) || isNaN(lat)) {
      return {
        isValid: false,
        error: 'Coordinates must be valid numeric values.',
      };
    }

    if (lng < -180 || lng > 180) {
      return {
        isValid: false,
        error: `Longitude ${lng} is out of valid bounds [-180, 180].`,
      };
    }

    if (lat < -90 || lat > 90) {
      return {
        isValid: false,
        error: `Latitude ${lat} is out of valid bounds [-90, 90].`,
      };
    }
  }

  const firstPoint = coordinates[0];
  const lastPoint = coordinates[coordinates.length - 1];

  const isClosed =
    Math.abs(firstPoint[0] - lastPoint[0]) < 1e-7 &&
    Math.abs(firstPoint[1] - lastPoint[1]) < 1e-7;

  if (!isClosed) {
    return {
      isValid: false,
      error: 'First and last coordinates of a GeoJSON polygon ring must be identical to close the boundary.',
    };
  }

  return { isValid: true };
}

/**
 * Computes the spherical surface geodesic area in square meters for a GeoJSON polygon outer ring.
 * Coordinates are formatted as [longitude, latitude] in decimal degrees.
 */
export function calculatePolygonAreaSqm(ring: number[][]): number {
  if (!ring || ring.length < 4) return 0;

  let total = 0;
  const len = ring.length;

  const toRadians = (deg: number) => (deg * Math.PI) / 180.0;

  for (let i = 0; i < len - 1; i++) {
    const p1 = ring[i];
    const p2 = ring[i + 1];

    const lambda1 = toRadians(p1[0]); // Longitude 1
    const phi1 = toRadians(p1[1]); // Latitude 1
    const lambda2 = toRadians(p2[0]); // Longitude 2
    const phi2 = toRadians(p2[1]); // Latitude 2

    total += (lambda2 - lambda1) * (2 + Math.sin(phi1) + Math.sin(phi2));
  }

  const area = Math.abs((total * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2.0);
  return Math.round(area * 100) / 100; // Round to 2 decimal places
}

/**
 * Computes complete parcel area metrics (sqm, sqft, sqYards, acres) for a GeoJSON polygon.
 * Supports both single ring `coordinates[0]` and full polygon arrays.
 */
export function calculateParcelMetrics(
  polygonCoordinates: number[][][] | number[][]
): ParcelAreaCalculation {
  const outerRing: number[][] = Array.isArray(polygonCoordinates[0][0])
    ? (polygonCoordinates as number[][][])[0]
    : (polygonCoordinates as number[][]);

  const sqm = calculatePolygonAreaSqm(outerRing);
  const sqft = Math.round(sqm * 10.76391041671 * 100) / 100;
  const sqYards = Math.round((sqft / 9.0) * 100) / 100;
  const acres = Math.round((sqm / 4046.8564224) * 10000) / 10000;

  return {
    sqm,
    sqft,
    sqYards,
    acres,
  };
}

/**
 * Normalizes various polygon input formats (GeoJSON object, 2D ring array, 3D array, or JSON string)
 * into a standardized GeoJSON 3D coordinates array `[[[lng, lat], ...]]` and ensures closed linear ring.
 */
export function normalizePolygonCoordinates(input: any): {
  isValid: boolean;
  coordinates?: number[][][];
  error?: string;
} {
  if (!input) {
    return { isValid: false, error: 'Polygon input is required.' };
  }

  let parsed = input;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch {
      return { isValid: false, error: 'Polygon string could not be parsed as valid JSON.' };
    }
  }

  let coords: any = parsed;
  if (parsed && typeof parsed === 'object' && parsed.type === 'Polygon' && Array.isArray(parsed.coordinates)) {
    coords = parsed.coordinates;
  }

  if (!Array.isArray(coords) || coords.length === 0) {
    return { isValid: false, error: 'Polygon must be an array of coordinates.' };
  }

  // If 2D array [[lng, lat], ...]
  let ring: number[][];
  if (Array.isArray(coords[0]) && typeof coords[0][0] === 'number') {
    ring = coords as number[][];
  } else if (Array.isArray(coords[0]) && Array.isArray(coords[0][0])) {
    ring = coords[0] as number[][];
  } else {
    return { isValid: false, error: 'Invalid coordinate array structure.' };
  }

  if (ring.length < 3) {
    return { isValid: false, error: 'Polygon boundary requires at least 3 vertices.' };
  }

  // Auto-close ring if not closed
  const first = ring[0];
  const last = ring[ring.length - 1];
  const isClosed = Math.abs(first[0] - last[0]) < 1e-7 && Math.abs(first[1] - last[1]) < 1e-7;
  const closedRing = isClosed ? ring : [...ring, [first[0], first[1]]];

  const validation = validateClosedPolygonRing(closedRing);
  if (!validation.isValid) {
    return { isValid: false, error: validation.error };
  }

  return {
    isValid: true,
    coordinates: [closedRing],
  };
}
