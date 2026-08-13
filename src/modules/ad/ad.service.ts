import { Advertisement, AdPlacement, AdStatus } from './ad.model';
import { Types } from 'mongoose';
import { AppError } from '../../utils';

export class AdService {
  static async getActiveAds(placement?: AdPlacement) {
    const now = new Date();
    const query: any = {
      status: 'active',
      startDate: { $lte: now },
      endDate: { $gte: now },
    };

    if (placement) {
      query.placement = placement;
    }

    const ads = await Advertisement.find(query).sort({ createdAt: -1 });

    // Atomically increment impression counts for fetched active ads
    if (ads.length > 0) {
      const adIds = ads.map((ad) => ad._id);
      Advertisement.updateMany({ _id: { $in: adIds } }, { $inc: { impressions: 1 } }).exec();
    }

    return ads;
  }

  static async recordClick(adId: string) {
    const updatedAd = await Advertisement.findByIdAndUpdate(
      adId,
      { $inc: { clicks: 1 } },
      { new: true }
    );
    if (!updatedAd) {
      throw new AppError('Advertisement not found', 404);
    }
    return updatedAd;
  }

  static async createAd(data: any, advertiserId: string) {
    const ad = await Advertisement.create({
      ...data,
      advertiser: new Types.ObjectId(advertiserId),
    });
    return ad;
  }

  static async getUserAds(userId: string) {
    return Advertisement.find({ advertiser: new Types.ObjectId(userId) }).sort({ createdAt: -1 });
  }

  static async updateAdStatus(adId: string, status: AdStatus) {
    const ad = await Advertisement.findByIdAndUpdate(adId, { status }, { new: true });
    if (!ad) throw new AppError('Advertisement not found', 404);
    return ad;
  }
}
