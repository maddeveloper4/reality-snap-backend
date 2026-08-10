import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Property } from '../property/property.model';
import { Lead } from '../lead/lead.model';
import { sendSuccess, asyncHandler } from '../../utils';

export const getDashboardAnalyticsController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [totalListings, activeListings, totalViews, totalLeads, leadsByStatus, viewsTrend] = await Promise.all([
    Property.countDocuments({ owner: userId }),
    Property.countDocuments({ owner: userId, status: 'active' }),
    Property.aggregate([
      { $match: { owner: userObjectId } },
      { $group: { _id: null, total: { $sum: '$views' } } },
    ]),
    Lead.countDocuments({ seller: userId }),
    Lead.aggregate([
      { $match: { seller: userObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Property.aggregate([
      { $match: { owner: userObjectId, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          views: { $sum: '$views' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return sendSuccess(res, 200, 'Dashboard analytics retrieved', {
    totalListings,
    activeListings,
    totalViews: totalViews[0]?.total || 0,
    totalLeads,
    leadsByStatus,
    viewsTrend,
  });
});
