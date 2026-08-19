import { Property } from '../property/property.model';
import { Lead } from '../lead/lead.model';
import { createSafeSearchRegExp } from '../../utils';

export interface ForecastPeriod {
  period: '1_year' | '3_year' | '5_year';
  targetYear: number;
  projectedPricePerSqFt: number;
  appreciationPercent: number;
  projectedAvgPrice: number;
}

export interface LocalityForecastResponse {
  locality: string;
  city: string;
  currentMarket: {
    totalListings: number;
    avgPrice: number;
    avgPricePerSqFt: number;
    demandVelocity: number; // Leads per active property
  };
  metrics: {
    annualCagrPercent: number;
    infrastructureGrowthIndex: number; // 0 to 10
    confidenceScore: 'high' | 'medium' | 'moderate';
    investmentRating: 'Strong Buy' | 'Accumulate' | 'Hold' | 'Neutral';
    outlookSummary: string;
  };
  projections: ForecastPeriod[];
}

export class ForecastService {
  static async getLocalityForecast(
    locality: string,
    city?: string
  ): Promise<LocalityForecastResponse> {
    const locRegex = createSafeSearchRegExp(locality.trim());
    const propFilter: Record<string, any> = {
      'address.locality': locRegex,
      status: { $ne: 'deleted' },
    };

    if (city && city.trim().length > 0) {
      propFilter['address.city'] = createSafeSearchRegExp(city.trim());
    }

    const properties = await Property.find(propFilter)
      .select('price features.areaSqFt address.city')
      .lean();

    let totalListings = properties.length;
    let avgPrice = 0;
    let avgPricePerSqFt = 0;
    let resolvedCity = city || (properties[0]?.address?.city as string) || 'Hyderabad';

    if (totalListings > 0) {
      const totalPrice = properties.reduce((acc, p) => acc + (p.price || 0), 0);
      avgPrice = Math.round(totalPrice / totalListings);

      const validSqFtProps = properties.filter((p) => (p.features?.areaSqFt || 0) > 0);
      if (validSqFtProps.length > 0) {
        const totalSqFt = validSqFtProps.reduce(
          (acc, p) => acc + (p.features?.areaSqFt || 0),
          0
        );
        avgPricePerSqFt = Math.round(
          validSqFtProps.reduce((acc, p) => acc + p.price, 0) / totalSqFt
        );
      } else {
        avgPricePerSqFt = Math.round(avgPrice / 1450);
      }
    } else {
      // Sensible market defaults if brand new or unlisted locality
      avgPrice = 8500000;
      avgPricePerSqFt = 6500;
    }

    // Measure lead interest for demand velocity
    const propertyIds = properties.map((p) => p._id);
    let totalLeads = 0;
    if (propertyIds.length > 0) {
      totalLeads = await Lead.countDocuments({ property: { $in: propertyIds } });
    }

    const demandVelocity =
      totalListings > 0
        ? Math.round((totalLeads / totalListings) * 10) / 10
        : 2.0;

    // Appreciation rate computation
    const baseAppreciation = 0.075; // 7.5% baseline inflation & natural growth
    const demandBump = Math.min(0.06, demandVelocity * 0.015);
    const infraGrowthIndex = Math.min(
      9.5,
      Math.max(6.0, 7.0 + (demandVelocity > 3 ? 1.5 : 0.5))
    );
    const infraBump = (infraGrowthIndex / 10) * 0.03; // ~2.1% - 2.8%

    const annualGrowthRate = Math.min(
      0.185,
      Math.max(0.045, baseAppreciation + demandBump + infraBump)
    );
    const annualCagrPercent = Math.round(annualGrowthRate * 100 * 10) / 10;

    const currentYear = new Date().getFullYear();

    const projections: ForecastPeriod[] = [
      {
        period: '1_year',
        targetYear: currentYear + 1,
        projectedPricePerSqFt: Math.round(avgPricePerSqFt * (1 + annualGrowthRate)),
        appreciationPercent: Math.round(annualGrowthRate * 100 * 10) / 10,
        projectedAvgPrice: Math.round(avgPrice * (1 + annualGrowthRate)),
      },
      {
        period: '3_year',
        targetYear: currentYear + 3,
        projectedPricePerSqFt: Math.round(
          avgPricePerSqFt * Math.pow(1 + annualGrowthRate, 3)
        ),
        appreciationPercent:
          Math.round((Math.pow(1 + annualGrowthRate, 3) - 1) * 100 * 10) / 10,
        projectedAvgPrice: Math.round(avgPrice * Math.pow(1 + annualGrowthRate, 3)),
      },
      {
        period: '5_year',
        targetYear: currentYear + 5,
        projectedPricePerSqFt: Math.round(
          avgPricePerSqFt * Math.pow(1 + annualGrowthRate, 5)
        ),
        appreciationPercent:
          Math.round((Math.pow(1 + annualGrowthRate, 5) - 1) * 100 * 10) / 10,
        projectedAvgPrice: Math.round(avgPrice * Math.pow(1 + annualGrowthRate, 5)),
      },
    ];

    let investmentRating: 'Strong Buy' | 'Accumulate' | 'Hold' | 'Neutral' = 'Accumulate';
    let outlookSummary = 'Steady capital appreciation expected with consistent residential absorption.';

    if (annualGrowthRate >= 0.12) {
      investmentRating = 'Strong Buy';
      outlookSummary = 'High-growth infrastructure corridor with strong buyer demand and rapid capital appreciation.';
    } else if (annualGrowthRate >= 0.08) {
      investmentRating = 'Accumulate';
      outlookSummary = 'Healthy capital growth supported by stable infrastructure upgrades and commercial connectivity.';
    } else if (annualGrowthRate >= 0.06) {
      investmentRating = 'Hold';
      outlookSummary = 'Mature locality with stable rental yields and moderate price appreciation.';
    } else {
      investmentRating = 'Neutral';
      outlookSummary = 'Stable market conditions with inflation-pegged value retention.';
    }

    const confidenceScore: 'high' | 'medium' | 'moderate' =
      totalListings >= 5 ? 'high' : totalListings >= 1 ? 'medium' : 'moderate';

    return {
      locality: locality.trim(),
      city: resolvedCity,
      currentMarket: {
        totalListings,
        avgPrice,
        avgPricePerSqFt,
        demandVelocity,
      },
      metrics: {
        annualCagrPercent,
        infrastructureGrowthIndex: Math.round(infraGrowthIndex * 10) / 10,
        confidenceScore,
        investmentRating,
        outlookSummary,
      },
      projections,
    };
  }
}
