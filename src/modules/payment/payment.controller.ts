import { Request, Response } from 'express';
import { PaymentService } from './payment.service';
import { PdfService } from '../../services/pdf.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const createOrderController = asyncHandler(async (req: Request, res: Response) => {
  const order = await PaymentService.createOrder(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Payment order created', order);
});

export const verifyPaymentController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.verifyPayment(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Payment verified and subscription activated', result);
});

export const verifyStripePaymentController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.verifyStripePayment(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Stripe payment verified and subscription activated', result);
});

export const applyCouponController = asyncHandler(async (req: Request, res: Response) => {
  const result = PaymentService.validateAndApplyCoupon(req.body);
  return sendSuccess(res, 200, 'Coupon applied successfully', result);
});

export const getActiveCouponsController = asyncHandler(async (_req: Request, res: Response) => {
  const coupons = PaymentService.getActiveCoupons();
  return sendSuccess(res, 200, 'Active promo coupons retrieved successfully', coupons);
});

export const getPlansController = asyncHandler(async (_req: Request, res: Response) => {
  const plans = PaymentService.getPlans();
  return sendSuccess(res, 200, 'Subscription plans retrieved successfully', plans);
});

export const getTaxInvoiceController = asyncHandler(async (req: Request, res: Response) => {
  const invoice = await PaymentService.generateTaxInvoice(req.params.transactionId, req.user!.id);
  return sendSuccess(res, 200, 'GST tax invoice retrieved successfully', invoice);
});

export const downloadTaxInvoicePdfController = asyncHandler(async (req: Request, res: Response) => {
  const invoice = await PaymentService.generateTaxInvoice(req.params.transactionId, req.user!.id);
  const pdfBuffer = await PdfService.generateInvoicePdf(invoice);

  const safeInvoiceNo = (invoice.invoiceNumber || req.params.transactionId).replace(/[^a-zA-Z0-9_-]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="invoice_${safeInvoiceNo}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.end(pdfBuffer);
});

export const renewSubscriptionController = asyncHandler(async (req: Request, res: Response) => {
  const subscriptionId = req.params.id || req.body.subscriptionId;
  const result = await PaymentService.renewSubscription(req.user!.id, subscriptionId);
  return sendSuccess(res, 200, result.message, result.subscription);
});

export const requestRefundController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.requestRefund(req.params.id, req.user!.id, req.body.reason);
  return sendSuccess(res, 200, result.message, result);
});

export const createUpgradeOrderController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.createUpgradeOrder(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Listing upgrade checkout order created', result);
});

export const verifyUpgradePaymentController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.verifyUpgradePayment(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Listing upgrade payment verified and property featured', result);
});

export const upgradeListingTierController = asyncHandler(async (req: Request, res: Response) => {
  const order = await PaymentService.upgradeListingTier(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Listing upgrade order created', order);
});

export const getMySubscriptionController = asyncHandler(async (req: Request, res: Response) => {
  const subscription = await PaymentService.getMySubscription(req.user!.id);
  return sendSuccess(res, 200, 'Subscription status retrieved', subscription);
});

export const getBillingHistoryController = asyncHandler(async (req: Request, res: Response) => {
  const { transactions, meta } = await PaymentService.getBillingHistory(req.user!.id, req.query);
  return sendSuccess(res, 200, 'Billing history retrieved', transactions, meta);
});

export const cancelSubscriptionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await PaymentService.cancelSubscription(req.user!.id, req.params.id);
  return sendSuccess(res, 200, result.message);
});

export const handleWebhookController = asyncHandler(async (req: Request, res: Response) => {
  const event = req.body.event || 'payment.captured';
  const payload = req.body.payload || req.body;
  const signature = (req.headers['x-razorpay-signature'] || req.headers['stripe-signature']) as string | undefined;
  const rawBody = (req as any).rawBody || req.body;
  const result = await PaymentService.handleWebhook(event, payload, signature, rawBody);
  return sendSuccess(res, 200, 'Webhook processed successfully', result);
});

export const getSubscriptionAnalyticsController = asyncHandler(async (_req: Request, res: Response) => {
  const analytics = await PaymentService.getSubscriptionAnalytics();
  return sendSuccess(res, 200, 'Platform subscription & revenue analytics retrieved', analytics);
});


