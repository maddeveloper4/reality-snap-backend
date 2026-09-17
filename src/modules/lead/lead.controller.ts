import { Request, Response } from 'express';
import { LeadService } from './lead.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const createLeadController = asyncHandler(async (req: Request, res: Response) => {
  const buyerId = req.user?.id;
  const lead = await LeadService.createLead(buyerId, req.body);
  return sendSuccess(res, 201, 'Inquiry submitted successfully', lead);
});

export const getLeadsController = asyncHandler(async (req: Request, res: Response) => {
  const { leads, meta } = await LeadService.getLeads(req.user!.id, req.user!.role, req.query as any);
  return sendSuccess(res, 200, 'Leads list retrieved', leads, meta);
});

export const getLeadByIdController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const lead = await LeadService.getLeadById(id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'Lead details retrieved successfully', lead);
});

export const updateLeadStatusController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const lead = await LeadService.updateLeadStatus(
    id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 200, 'Lead status updated successfully', lead);
});

export const getMarketplaceLeadsController = asyncHandler(async (req: Request, res: Response) => {
  const { leads, meta } = await LeadService.getMarketplaceLeads(req.query as any);
  return sendSuccess(res, 200, 'Marketplace leads retrieved successfully', leads, meta);
});

export const purchaseLeadController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const lead = await LeadService.purchaseLead(id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, 'Lead unlocked and purchased successfully', lead);
});

export const deleteLeadController = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await LeadService.deleteLead(id, req.user!.id, req.user!.role);
  return sendSuccess(res, 200, result.message);
});

export const exportLeadsController = asyncHandler(async (req: Request, res: Response) => {
  const { leads } = await LeadService.getLeads(req.user!.id, req.user!.role, { limit: 1000 } as any);
  const format = req.query.format || 'json';
  if (format === 'csv') {
    const isAdmin = req.user!.role === 'admin';
    const headers = isAdmin
      ? ['ID', 'Name', 'Email', 'Phone', 'Status', 'Message', 'CreatedAt']
      : ['ID', 'Name', 'Email', 'Status', 'Message', 'CreatedAt'];

    const rows = leads.map((l: any) => {
      const base = [
        l._id,
        `"${l.name || ''}"`,
        `"${l.email || ''}"`,
      ];
      if (isAdmin) {
        base.push(`"${l.phone || ''}"`);
      }
      base.push(
        `"${l.status || ''}"`,
        `"${(l.message || '').replace(/"/g, '""')}"`,
        `"${l.createdAt ? new Date(l.createdAt).toISOString() : ''}"`
      );
      return base;
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');
    return res.status(200).send(csvContent);
  }
  return sendSuccess(res, 200, 'Leads export generated', leads);
});

export const createLeadWebhookController = asyncHandler(async (req: Request, res: Response) => {
  const webhook = await LeadService.createWebhook(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Outbound lead webhook registered successfully', webhook);
});

export const getLeadWebhooksController = asyncHandler(async (req: Request, res: Response) => {
  const webhooks = await LeadService.getWebhooks(req.user!.id);
  return sendSuccess(res, 200, 'Configured webhooks retrieved', webhooks);
});

export const deleteLeadWebhookController = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeadService.deleteWebhook(req.params.id, req.user!.id);
  return sendSuccess(res, 200, result.message);
});

export const testLeadWebhookController = asyncHandler(async (req: Request, res: Response) => {
  const result = await LeadService.testWebhook(req.params.id, req.user!.id);
  return sendSuccess(res, 200, result.message, result);
});

