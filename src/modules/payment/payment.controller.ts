import { Request, Response } from 'express';
import { PaymentService } from './payment.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const createOrderController = asyncHandler(async (req: Request, res: Response) => {
  const order = await PaymentService.createOrder(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Payment order created', order);
});

export const verifyPaymentController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.verifyPayment(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Payment verified and subscription activated', result);
});

export const upgradeListingTierController = asyncHandler(async (req: Request, res: Response) => {
  const property = await PaymentService.upgradeListingTier(
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 200, 'Listing tier upgraded successfully', property);
});

export const getMySubscriptionController = asyncHandler(async (req: Request, res: Response) => {
  const subscription = await PaymentService.getUserSubscription(req.user!.id);
  return sendSuccess(res, 200, 'Subscription status retrieved', subscription);
});

export const getBillingHistoryController = asyncHandler(async (req: Request, res: Response) => {
  const transactions = await PaymentService.getBillingHistory(req.user!.id);
  return sendSuccess(res, 200, 'Billing history retrieved', transactions);
});

export const cancelSubscriptionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.cancelSubscription(req.user!.id, req.params.id);
  return sendSuccess(res, 200, result.message);
});

export const handleWebhookController = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  const rawBody = (req as any).rawBody;
  const result = await PaymentService.handleWebhook(signature, req.body, rawBody);
  return sendSuccess(res, 200, 'Webhook processed successfully', result);
});

