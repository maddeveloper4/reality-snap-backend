import { ForecastService } from '../../src/modules/analytics/forecast.service';
import { Property } from '../../src/modules/property/property.model';
import { Lead } from '../../src/modules/lead/lead.model';

jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/lead/lead.model');

describe('Unit: Locality Appreciation Forecast Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should generate multi-year appreciation forecasts with active inventory', async () => {
    (Property.find as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { _id: 'p1', price: 10000000, features: { areaSqFt: 2000 }, address: { city: 'Hyderabad' } },
          { _id: 'p2', price: 12000000, features: { areaSqFt: 2000 }, address: { city: 'Hyderabad' } },
        ]),
      }),
    });

    (Lead.countDocuments as jest.Mock).mockResolvedValue(6);

    const forecast = await ForecastService.getLocalityForecast('Gachibowli', 'Hyderabad');

    expect(forecast.locality).toBe('Gachibowli');
    expect(forecast.city).toBe('Hyderabad');
    expect(forecast.currentMarket.totalListings).toBe(2);
    expect(forecast.currentMarket.avgPrice).toBe(11000000);
    expect(forecast.currentMarket.avgPricePerSqFt).toBe(5500);
    expect(forecast.projections).toHaveLength(3);

    const [y1, y3, y5] = forecast.projections;
    expect(y1.period).toBe('1_year');
    expect(y3.period).toBe('3_year');
    expect(y5.period).toBe('5_year');
    expect(y1.projectedPricePerSqFt).toBeGreaterThan(forecast.currentMarket.avgPricePerSqFt);
    expect(y3.projectedPricePerSqFt).toBeGreaterThan(y1.projectedPricePerSqFt);
    expect(y5.projectedPricePerSqFt).toBeGreaterThan(y3.projectedPricePerSqFt);
    expect(forecast.metrics.annualCagrPercent).toBeGreaterThan(0);
    expect(forecast.metrics.investmentRating).toBeDefined();
  });

  it('should fallback to baseline projections when locality has no existing listings', async () => {
    (Property.find as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([]),
      }),
    });

    const forecast = await ForecastService.getLocalityForecast('NewCorridor', 'Bengaluru');

    expect(forecast.locality).toBe('NewCorridor');
    expect(forecast.currentMarket.totalListings).toBe(0);
    expect(forecast.currentMarket.avgPricePerSqFt).toBe(6500);
    expect(forecast.metrics.confidenceScore).toBe('moderate');
    expect(forecast.projections).toHaveLength(3);
  });
});
