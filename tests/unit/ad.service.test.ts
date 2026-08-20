import { AdService } from '../../src/modules/ad/ad.service';
import { Advertisement } from '../../src/modules/ad/ad.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/ad/ad.model');

describe('Unit: AdService', () => {
  const validAdvertiserId = new Types.ObjectId().toString();
  const competitorAdvertiserId = new Types.ObjectId().toString();
  const validAdId = new Types.ObjectId().toString();
  const validCreativeId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getActiveAds', () => {
    it('should return active advertisements with A/B creative rotation', async () => {
      const mockAd = {
        _id: new Types.ObjectId(validAdId),
        title: 'Hero Banner Ad',
        placement: 'hero_banner',
        imageUrl: 'https://example.com/main.png',
        targetUrl: 'https://example.com',
        isABTestEnabled: true,
        creatives: [
          {
            _id: new Types.ObjectId(validCreativeId),
            title: 'Variant B',
            imageUrl: 'https://example.com/b.png',
            targetUrl: 'https://example.com/b',
            weight: 5,
          },
        ],
        toObject: function () {
          return { ...this };
        },
      };

      const populateChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([mockAd]),
      };
      (Advertisement.find as jest.Mock).mockReturnValue(populateChain);
      (Advertisement.updateMany as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
      });

      const ads = await AdService.getActiveAds({ placement: 'hero_banner' });

      expect(Advertisement.find).toHaveBeenCalled();
      expect(ads).toHaveLength(1);
      expect(ads[0].activeCreative).toBeDefined();
      expect(ads[0].activeCreative.title).toBe('Variant B');
    });
  });

  describe('recordImpression & recordBatchImpressions', () => {
    it('should throw AppError 400 if ad ID is invalid', async () => {
      await expect(AdService.recordImpression('invalid-id')).rejects.toThrow(AppError);
    });

    it('should throw AppError 404 if ad is not found', async () => {
      (Advertisement.findById as jest.Mock).mockResolvedValue(null);

      await expect(AdService.recordImpression(validAdId)).rejects.toThrow(AppError);
    });

    it('should increment impression count on valid ad ID', async () => {
      const mockAd = {
        _id: validAdId,
        impressions: 5,
        budget: { costPerImpression: 0.5, spentAmount: 10 },
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const result = await AdService.recordImpression(validAdId);
      expect(mockAd.impressions).toBe(6);
      expect(mockAd.budget.spentAmount).toBe(10.5);
      expect(result.impressions).toBe(6);
    });

    it('should record batch impressions successfully', async () => {
      (Advertisement.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 2 });

      const id1 = new Types.ObjectId().toString();
      const id2 = new Types.ObjectId().toString();
      const result = await AdService.recordBatchImpressions([id1, id2]);

      expect(Advertisement.updateMany).toHaveBeenCalled();
      expect(result.message).toContain('2 impressions recorded');
    });
  });

  describe('recordClick & recordCreativeClick', () => {
    it('should increment click count on valid ad', async () => {
      const mockAd = {
        _id: validAdId,
        clicks: 10,
        targetUrl: 'https://example.com/project',
        budget: { costPerClick: 5, spentAmount: 50 },
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const result = await AdService.recordClick(validAdId);
      expect(mockAd.clicks).toBe(11);
      expect(mockAd.budget.spentAmount).toBe(55);
      expect(result.clicks).toBe(11);
    });

    it('should record creative variant click and update ad metrics', async () => {
      const mockCreative = {
        _id: new Types.ObjectId(validCreativeId),
        clicks: 3,
        targetUrl: 'https://example.com/variant-target',
      };
      const mockAd = {
        _id: validAdId,
        clicks: 10,
        creatives: [mockCreative],
        budget: { costPerClick: 2, spentAmount: 20 },
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const result = await AdService.recordCreativeClick(validAdId, validCreativeId);
      expect(mockCreative.clicks).toBe(4);
      expect(mockAd.clicks).toBe(11);
      expect(result.targetUrl).toBe('https://example.com/variant-target');
    });
  });

  describe('Sub-resources: Creatives Management', () => {
    it('should add a creative variant to campaign', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
        creatives: [] as any[],
        isABTestEnabled: false,
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const creative = await AdService.addCreative(validAdId, validAdvertiserId, 'agent', {
        title: 'Variant Green CTA',
        imageUrl: 'https://example.com/green.jpg',
        targetUrl: 'https://example.com/green',
        weight: 10,
        tag: 'Spring Discount',
      });

      expect(mockAd.creatives).toHaveLength(1);
      expect(mockAd.isABTestEnabled).toBe(true);
      expect(creative.title).toBe('Variant Green CTA');
    });

    it('should update creative variant', async () => {
      const mockCreative = {
        _id: new Types.ObjectId(validCreativeId),
        title: 'Old Title',
        weight: 1,
      };
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
        creatives: [mockCreative],
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const updated = await AdService.updateCreative(
        validAdId,
        validCreativeId,
        validAdvertiserId,
        'agent',
        { title: 'New Title', weight: 5 }
      );

      expect(mockCreative.title).toBe('New Title');
      expect(mockCreative.weight).toBe(5);
      expect(updated.title).toBe('New Title');
    });

    it('should delete creative variant', async () => {
      const mockCreative = {
        _id: new Types.ObjectId(validCreativeId),
      };
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
        creatives: [mockCreative],
        isABTestEnabled: true,
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const result = await AdService.deleteCreative(
        validAdId,
        validCreativeId,
        validAdvertiserId,
        'agent'
      );
      expect(mockAd.creatives).toHaveLength(0);
      expect(mockAd.isABTestEnabled).toBe(false);
      expect(result.message).toContain('removed successfully');
    });
  });

  describe('getABTestResults', () => {
    it('should calculate CTR for variants and detect winning variant', async () => {
      const mockAd = {
        _id: validAdId,
        title: 'Diwali Launch Promo',
        advertiser: new Types.ObjectId(validAdvertiserId),
        isABTestEnabled: true,
        creatives: [
          {
            _id: new Types.ObjectId(),
            title: 'Variant A (Red)',
            impressions: 1000,
            clicks: 20, // 2% CTR
            weight: 1,
          },
          {
            _id: new Types.ObjectId(),
            title: 'Variant B (Gold)',
            impressions: 1000,
            clicks: 65, // 6.5% CTR
            weight: 1,
          },
        ],
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const results = await AdService.getABTestResults(validAdId, validAdvertiserId, 'agent');

      expect(results.totalVariants).toBe(2);
      expect(results.variants[0].ctrPercentage).toBe(2);
      expect(results.variants[1].ctrPercentage).toBe(6.5);
      expect(results.winner?.title).toBe('Variant B (Gold)');
      expect(results.winner?.ctrPercentage).toBe(6.5);
    });
  });

  describe('getSponsoredListings', () => {
    it('should return sponsored property listings', async () => {
      const mockListings = [{ _id: 'ad1', sponsoredType: 'property' }];
      const findChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockListings),
      };
      (Advertisement.find as jest.Mock).mockReturnValue(findChain);

      const listings = await AdService.getSponsoredListings({ type: 'property' });
      expect(listings).toEqual(mockListings);
    });
  });

  describe('getAdminAdOverview', () => {
    it('should aggregate system-wide ad monetization overview', async () => {
      (Advertisement.countDocuments as jest.Mock)
        .mockResolvedValueOnce(50) // total
        .mockResolvedValueOnce(30); // active

      (Advertisement.aggregate as jest.Mock)
        .mockResolvedValueOnce([{ totalImpressions: 50000, totalClicks: 2500, totalSpent: 12500 }])
        .mockResolvedValueOnce([
          { _id: 'hero_banner', count: 20, activeCount: 15 },
          { _id: 'search_sidebar', count: 30, activeCount: 15 },
        ]);

      const overview = await AdService.getAdminAdOverview();

      expect(overview.totalAds).toBe(50);
      expect(overview.activeAds).toBe(30);
      expect(overview.totalImpressions).toBe(50000);
      expect(overview.totalClicks).toBe(2500);
      expect(overview.overallCtrPercentage).toBe(5);
      expect(overview.totalRevenueSpent).toBe(12500);
      expect(overview.placementBreakdown).toHaveLength(2);
    });
  });
});
