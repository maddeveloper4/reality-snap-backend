import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Property } from '../property/property.model';
import { Lead } from '../lead/lead.model';
import { HotspotsService } from './hotspots.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const getDashboardAnalyticsController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const userRole = req.user!.role;
  const isOwnerFilter = userRole === 'admin' ? {} : { owner: userId };
  const isOwnerObjFilter = userRole === 'admin' ? {} : { owner: userObjectId };
  const isLeadFilter = userRole === 'admin' ? {} : { assignedTo: userId };
  const isLeadObjFilter = userRole === 'admin' ? {} : { assignedTo: userObjectId };

  const [totalListings, activeListings, totalViews, totalLeads, leadsByStatus, viewsTrend] = await Promise.all([
    Property.countDocuments(isOwnerFilter),
    Property.countDocuments({ ...isOwnerFilter, status: 'available' }),
    Property.aggregate([
      { $match: isOwnerObjFilter },
      { $group: { _id: null, total: { $sum: '$views' } } },
    ]),
    Lead.countDocuments(isLeadFilter),
    Lead.aggregate([
      { $match: isLeadObjFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Property.aggregate([
      { $match: { ...isOwnerObjFilter, createdAt: { $gte: thirtyDaysAgo } } },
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

export const getLocalityHotspotsController = asyncHandler(async (req: Request, res: Response) => {
  const city = typeof req.query.city === 'string' ? req.query.city : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 20;

  const data = await HotspotsService.getLocalityHotspots(city, limit);
  return sendSuccess(res, 200, 'Locality hotspots and heatmap data retrieved successfully', data);
});

export const getLocalityForecastController = asyncHandler(async (req: Request, res: Response) => {
  const locality = req.params.locality;
  const city = typeof req.query.city === 'string' ? req.query.city : undefined;

  const { ForecastService } = await import('./forecast.service');
  const data = await ForecastService.getLocalityForecast(locality, city);
  return sendSuccess(res, 200, 'Locality appreciation forecast retrieved successfully', data);
});
