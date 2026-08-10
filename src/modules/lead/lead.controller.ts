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

export const updateLeadStatusController = asyncHandler(async (req: Request, res: Response) => {
  const lead = await LeadService.updateLeadStatus(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body
  );
  return sendSuccess(res, 200, 'Lead status updated successfully', lead);
});
