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
