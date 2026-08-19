import { Property } from '../property/property.model';
import { Lead } from '../lead/lead.model';
import { createSafeSearchRegExp } from '../../utils';

export interface LocalityHotspotItem {
  locality: string;
  city: string;
  totalListings: number;
  totalViews: number;
  totalLeads: number;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  avgPriceSqFt: number;
  centroid: [number, number]; // [longitude, latitude]
  demandIntensityScore: number; // 0 to 100
  heatLevel: 'high' | 'medium' | 'emerging' | 'moderate';
}

export interface GeoJsonHeatmapFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  properties: {
    locality: string;
    city: string;
    totalListings: number;
    totalViews: number;
    avgPrice: number;
    avgPriceSqFt: number;
    demandIntensityScore: number;
    intensity: number; // Normalized 0.0 to 1.0 for Leaflet / Mapbox heatmap layer
    heatLevel: 'high' | 'medium' | 'emerging' | 'moderate';
  };
}

export interface HotspotsResponsePayload {
  city?: string;
  totalLocalities: number;
  hotspots: LocalityHotspotItem[];
  geoJson: {
    type: 'FeatureCollection';
    features: GeoJsonHeatmapFeature[];
  };
}

export class HotspotsService {
  /**
   * Calculates a normalized demand intensity score (0-100) based on listing density, view volume, and lead interest.
   */
  static calculateIntensityScore(
    listings: number,
    views: number,
    leads: number,
    maxListings: number,
    maxViews: number
  ): number {
    const listingWeight = 0.35;
    const viewsWeight = 0.45;
    const leadsWeight = 0.20;

    const normListings = maxListings > 0 ? Math.min(1, listings / maxListings) : 0;
    const normViews = maxViews > 0 ? Math.min(1, views / maxViews) : 0;
    const normLeads = Math.min(1, leads / 10);

    const rawScore =
      normListings * listingWeight +
      normViews * viewsWeight +
      normLeads * leadsWeight;

    return Math.max(10, Math.min(100, Math.round(rawScore * 100)));
  }

  /**
   * Assigns qualitative heat level based on demand intensity score.
   */
  static getHeatLevel(score: number): 'high' | 'medium' | 'emerging' | 'moderate' {
    if (score >= 75) return 'high';
    if (score >= 50) return 'medium';
    if (score >= 25) return 'emerging';
    return 'moderate';
  }

  /**
   * Aggregates property and market demand data into locality clusters and GeoJSON heatmap layers.
   */
  static async getLocalityHotspots(city?: string, limit = 20): Promise<HotspotsResponsePayload> {
    const matchStage: Record<string, any> = { status: 'available' };

    if (city && city.trim()) {
      matchStage['address.city'] = createSafeSearchRegExp(city.trim());
    }

    // Pipeline 1: Aggregate listings by locality
    const localityAgg = await Property.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            locality: '$address.locality',
            city: '$address.city',
          },
          totalListings: { $sum: 1 },
          totalViews: { $sum: '$views' },
          avgPrice: { $avg: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
          avgAreaSqFt: { $avg: '$features.areaSqFt' },
          coordinatesList: { $push: '$location.coordinates' },
        },
      },
      { $sort: { totalViews: -1, totalListings: -1 } },
      { $limit: limit },
    ]);

    if (localityAgg.length === 0) {
      return {
        city: city || undefined,
        totalLocalities: 0,
        hotspots: [],
        geoJson: {
          type: 'FeatureCollection',
          features: [],
        },
      };
    }

    // Find max views and listings for normalisation
    const maxViews = Math.max(...localityAgg.map((l) => l.totalViews || 1), 1);
    const maxListings = Math.max(...localityAgg.map((l) => l.totalListings || 1), 1);

    // Compute metrics and centroid per cluster
    const hotspots: LocalityHotspotItem[] = localityAgg.map((item) => {
      const locName = item._id.locality || 'Unknown Locality';
      const cityName = item._id.city || 'Unknown City';

      // Compute centroid [lng, lat]
      const validCoords: number[][] = (item.coordinatesList || []).filter(
        (c: any) => Array.isArray(c) && c.length === 2 && !isNaN(c[0]) && !isNaN(c[1])
      );

      let centroidLng = 78.4867; // Default Hyderabad fallback lng
      let centroidLat = 17.3850; // Default Hyderabad fallback lat

      if (validCoords.length > 0) {
        const sumLng = validCoords.reduce((acc, c) => acc + c[0], 0);
        const sumLat = validCoords.reduce((acc, c) => acc + c[1], 0);
        centroidLng = Math.round((sumLng / validCoords.length) * 1000000) / 1000000;
        centroidLat = Math.round((sumLat / validCoords.length) * 1000000) / 1000000;
      }

      const avgArea = item.avgAreaSqFt || 1500;
      const avgPrice = Math.round(item.avgPrice || 0);
      const avgPriceSqFt = avgArea > 0 ? Math.round(avgPrice / avgArea) : 0;

      const demandScore = this.calculateIntensityScore(
        item.totalListings,
        item.totalViews,
        Math.round(item.totalViews * 0.05), // Estimated conversion
        maxListings,
        maxViews
      );

      const heatLevel = this.getHeatLevel(demandScore);

      return {
        locality: locName,
        city: cityName,
        totalListings: item.totalListings,
        totalViews: item.totalViews,
        totalLeads: Math.round(item.totalViews * 0.05),
        avgPrice,
        minPrice: Math.round(item.minPrice || 0),
        maxPrice: Math.round(item.maxPrice || 0),
        avgPriceSqFt,
        centroid: [centroidLng, centroidLat],
        demandIntensityScore: demandScore,
        heatLevel,
      };
    });

    // Sort by demandIntensityScore descending
    hotspots.sort((a, b) => b.demandIntensityScore - a.demandIntensityScore);

    // Build GeoJSON FeatureCollection
    const features: GeoJsonHeatmapFeature[] = hotspots.map((h) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: h.centroid,
      },
      properties: {
        locality: h.locality,
        city: h.city,
        totalListings: h.totalListings,
        totalViews: h.totalViews,
        avgPrice: h.avgPrice,
        avgPriceSqFt: h.avgPriceSqFt,
        demandIntensityScore: h.demandIntensityScore,
        intensity: Math.round((h.demandIntensityScore / 100.0) * 100) / 100,
        heatLevel: h.heatLevel,
      },
    }));

    return {
      city: city || undefined,
      totalLocalities: hotspots.length,
      hotspots,
      geoJson: {
        type: 'FeatureCollection',
        features,
      },
    };
  }
}
