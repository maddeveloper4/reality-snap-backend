import { Request, Response } from 'express';
import { NewsletterService } from './newsletter.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const subscribeNewsletterController = asyncHandler(async (req: Request, res: Response) => {
  const subscription = await NewsletterService.subscribe(req.body);
  return sendSuccess(res, 200, 'Subscribed to magazine newsletter successfully', subscription);
});

export const unsubscribeNewsletterController = asyncHandler(async (req: Request, res: Response) => {
  const subscription = await NewsletterService.unsubscribe(req.body);
  return sendSuccess(res, 200, 'Unsubscribed from magazine newsletter successfully', subscription);
});

export const getSubscribersController = asyncHandler(async (req: Request, res: Response) => {
  const { subscribers, meta } = await NewsletterService.getSubscribers(req.query as any);
  return sendSuccess(res, 200, 'Subscribers list retrieved successfully', subscribers, meta);
});
