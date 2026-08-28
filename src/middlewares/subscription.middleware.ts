import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { Subscription, PlanTier } from '../modules/payment/subscription.model';
import { Property } from '../modules/property/property.model';
import { AppError } from '../utils';

export type UserPlan = PlanTier | 'free';

const PLAN_HIERARCHY: Record<UserPlan, number> = {
  free: 0,
  silver: 1,
  gold: 2,
  platinum: 3,
};

export const PLAN_LISTING_LIMITS: Record<UserPlan, number> = {
  free: 2,
  silver: 10,
  gold: 50,
  platinum: Infinity,
};

/**
 * Middleware that restricts route access to users with at least the specified subscription plan tier.
 */
export const requireSubscriptionPlan = (minPlan: 'silver' | 'gold' | 'platinum') => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required to access subscription features', 401));
    }

    // Admins bypass subscription restrictions
    if (req.user.role === 'admin') {
      return next();
    }

    const activeSubscription = await Subscription.findOne({
      user: new Types.ObjectId(req.user.id),
      status: 'active',
      endDate: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    const userPlan: UserPlan = activeSubscription?.plan || 'free';
    const userRank = PLAN_HIERARCHY[userPlan] || 0;
    const requiredRank = PLAN_HIERARCHY[minPlan];

    if (userRank < requiredRank) {
      return next(
        new AppError(
          `This feature requires an active ${minPlan.toUpperCase()} subscription tier or higher. Your current tier is ${userPlan.toUpperCase()}.`,
          403
        )
      );
    }

    (req as any).subscription = activeSubscription;
    next();
  };
};

/**
 * Middleware that verifies the user has not exceeded their plan-allowed property listing limit.
 */
export const enforceListingQuota = () => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (req.user.role === 'admin') {
      return next();
    }

    const activeSubscription = await Subscription.findOne({
      user: new Types.ObjectId(req.user.id),
      status: 'active',
      endDate: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    const userPlan: UserPlan = activeSubscription?.plan || 'free';
    const allowedLimit = PLAN_LISTING_LIMITS[userPlan] ?? 2;

    if (allowedLimit !== Infinity) {
      const currentListingsCount = await Property.countDocuments({
        owner: new Types.ObjectId(req.user.id),
        status: { $in: ['available', 'pending'] },
      });

      if (currentListingsCount >= allowedLimit) {
        return next(
          new AppError(
            `Listing quota exceeded. Your ${userPlan.toUpperCase()} tier allows up to ${allowedLimit} active listings. Please upgrade your subscription to post more properties.`,
            403
          )
        );
      }
    }

    (req as any).subscription = activeSubscription;
    next();
  };
};
