import { AdService } from '../../src/modules/ad/ad.service';
import { Advertisement } from '../../src/modules/ad/ad.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/ad/ad.model');

describe('Unit: AdService', () => {
  const validAdvertiserId = new Types.ObjectId().toString();
  const competitorAdvertiserId = new Types.ObjectId().toString();
  const validAdId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getActiveAds', () => {
    it('should return active advertisements and trigger impression increment', async () => {
      const mockAds = [
        { _id: new Types.ObjectId(validAdId), title: 'Hero Banner Ad', placement: 'hero_banner' },
      ];
      (Advertisement.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockResolvedValue(mockAds),
      });
      (Advertisement.updateMany as jest.Mock).mockReturnValue({
        exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
      });

      const ads = await AdService.getActiveAds('hero_banner');

      expect(Advertisement.find).toHaveBeenCalled();
      expect(Advertisement.updateMany).toHaveBeenCalledWith(
        { _id: { $in: [mockAds[0]._id] } },
        { $inc: { impressions: 1 } }
      );
      expect(ads).toEqual(mockAds);
    });
  });

  describe('recordImpression & recordBatchImpressions', () => {
    it('should throw AppError 400 if ad ID is invalid', async () => {
      await expect(AdService.recordImpression('invalid-id')).rejects.toThrow(AppError);
    });

    it('should throw AppError 404 if ad is not found', async () => {
      (Advertisement.findByIdAndUpdate as jest.Mock).mockResolvedValue(null);

      await expect(AdService.recordImpression(validAdId)).rejects.toThrow(AppError);
    });

    it('should increment impression count on valid ad ID', async () => {
      const mockUpdated = { _id: validAdId, impressions: 5 };
      (Advertisement.findByIdAndUpdate as jest.Mock).mockResolvedValue(mockUpdated);

      const result = await AdService.recordImpression(validAdId);
      expect(Advertisement.findByIdAndUpdate).toHaveBeenCalledWith(
        validAdId,
        { $inc: { impressions: 1 } },
        { new: true }
      );
      expect(result.impressions).toBe(5);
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

  describe('recordClick', () => {
    it('should throw AppError 400 on invalid ad ID', async () => {
      await expect(AdService.recordClick('invalid-id')).rejects.toThrow(AppError);
    });

    it('should throw AppError 404 if ad not found', async () => {
      (Advertisement.findByIdAndUpdate as jest.Mock).mockResolvedValue(null);

      await expect(AdService.recordClick(validAdId)).rejects.toThrow(AppError);
    });

    it('should increment click count on valid ad', async () => {
      const mockAd = { _id: validAdId, clicks: 10, targetUrl: 'https://example.com/project' };
      (Advertisement.findByIdAndUpdate as jest.Mock).mockResolvedValue(mockAd);

      const result = await AdService.recordClick(validAdId);
      expect(Advertisement.findByIdAndUpdate).toHaveBeenCalledWith(
        validAdId,
        { $inc: { clicks: 1 } },
        { new: true }
      );
      expect(result.clicks).toBe(10);
    });
  });

  describe('createAd', () => {
    it('should create new ad linked to advertiser', async () => {
      const payload = {
        title: 'Luxury Villa Promotion',
        placement: 'hero_banner' as const,
        imageUrl: 'https://example.com/ad.png',
        targetUrl: 'https://example.com/villas',
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000 * 30),
        tier: 'premium' as const,
      };

      const mockCreated = { _id: validAdId, ...payload, advertiser: validAdvertiserId };
      (Advertisement.create as jest.Mock).mockResolvedValue(mockCreated);

      const result = await AdService.createAd(payload, validAdvertiserId);
      expect(Advertisement.create).toHaveBeenCalled();
      expect(result).toEqual(mockCreated);
    });
  });

  describe('getUserAds', () => {
    it('should return paginated list of user ads', async () => {
      const mockAds = [{ _id: validAdId, title: 'My Campaign' }];
      (Advertisement.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockAds),
      });
      (Advertisement.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await AdService.getUserAds(validAdvertiserId, { page: 1, limit: 10 });
      expect(result.ads).toEqual(mockAds);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('getAdById', () => {
    it('should throw AppError 403 if competitor attempts to view ad details (IDOR)', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: { _id: new Types.ObjectId(validAdvertiserId) },
      };
      (Advertisement.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAd),
      });

      await expect(
        AdService.getAdById(validAdId, competitorAdvertiserId, 'agent')
      ).rejects.toThrow(AppError);
    });

    it('should return ad if caller is owner', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: { _id: new Types.ObjectId(validAdvertiserId) },
        title: 'Campaign 1',
      };
      (Advertisement.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockAd),
      });

      const result = await AdService.getAdById(validAdId, validAdvertiserId, 'agent');
      expect(result).toEqual(mockAd);
    });
  });

  describe('updateAdStatus', () => {
    it('should throw AppError 403 if competitor attempts to update ad status (IDOR)', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
        status: 'active',
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      await expect(
        AdService.updateAdStatus(validAdId, competitorAdvertiserId, 'agent', 'paused')
      ).rejects.toThrow(AppError);
    });

    it('should update ad status when caller is the owner', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
        status: 'active',
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const result = await AdService.updateAdStatus(validAdId, validAdvertiserId, 'agent', 'paused');
      expect(mockAd.status).toBe('paused');
      expect(mockAd.save).toHaveBeenCalled();
      expect(result).toBe(mockAd);
    });

    it('should allow admin to update any ad status', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
        status: 'active',
        save: jest.fn().mockResolvedValue(true),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const result = await AdService.updateAdStatus(validAdId, 'admin-id', 'admin', 'expired');
      expect(mockAd.status).toBe('expired');
      expect(mockAd.save).toHaveBeenCalled();
      expect(result).toBe(mockAd);
    });
  });

  describe('deleteAd', () => {
    it('should throw AppError 403 if competitor attempts to delete ad (IDOR)', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      await expect(
        AdService.deleteAd(validAdId, competitorAdvertiserId, 'agent')
      ).rejects.toThrow(AppError);
    });

    it('should delete ad when caller is owner', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);
      (Advertisement.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      const result = await AdService.deleteAd(validAdId, validAdvertiserId, 'agent');
      expect(Advertisement.deleteOne).toHaveBeenCalledWith({ _id: validAdId });
      expect(result.message).toContain('deleted successfully');
    });
  });

  describe('getAdAnalytics', () => {
    it('should throw AppError 403 if competitor attempts to get ad analytics (IDOR)', async () => {
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      await expect(
        AdService.getAdAnalytics(validAdId, competitorAdvertiserId, 'agent')
      ).rejects.toThrow(AppError);
    });

    it('should calculate CTR and days remaining correctly for owner', async () => {
      const futureDate = new Date(Date.now() + 86400000 * 10);
      const mockAd = {
        _id: validAdId,
        advertiser: new Types.ObjectId(validAdvertiserId),
        title: 'Campaign A',
        placement: 'hero_banner',
        tier: 'premium',
        status: 'active',
        impressions: 1000,
        clicks: 45,
        startDate: new Date(),
        endDate: futureDate,
      };
      (Advertisement.findById as jest.Mock).mockResolvedValue(mockAd);

      const analytics = await AdService.getAdAnalytics(validAdId, validAdvertiserId, 'agent');

      expect(analytics.impressions).toBe(1000);
      expect(analytics.clicks).toBe(45);
      expect(analytics.ctrPercentage).toBe(4.5);
      expect(analytics.isExpired).toBe(false);
      expect(analytics.daysRemaining).toBeGreaterThanOrEqual(9);
    });
  });
});
