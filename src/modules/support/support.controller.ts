import { Request, Response } from 'express';
import { SupportService } from './support.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const createTicketController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const ticket = await SupportService.createTicket(userId, req.body);
  return sendSuccess(res, 201, 'Support ticket created successfully', ticket);
});

export const getUserTicketsController = asyncHandler(async (req: Request, res: Response) => {
  const { tickets, meta } = await SupportService.getUserTickets(req.user!.id, req.query as any);
  return sendSuccess(res, 200, 'User support tickets retrieved successfully', tickets, meta);
});

export const getTicketByIdController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const role = req.user?.role;
  const ticket = await SupportService.getTicketById(req.params.id, userId, role);
  return sendSuccess(res, 200, 'Ticket details retrieved successfully', ticket);
});

export const addReplyController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const userName = req.user ? `${req.user.firstName} ${req.user.lastName}` : 'Guest';
  const role = req.user?.role;
  const ticket = await SupportService.addReply(req.params.id, userId, userName, role, req.body);
  return sendSuccess(res, 200, 'Reply added to ticket successfully', ticket);
});

export const updateTicketStatusController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const role = req.user?.role;
  const ticket = await SupportService.updateTicketStatus(req.params.id, userId, role, req.body);
  return sendSuccess(res, 200, 'Ticket status updated successfully', ticket);
});

export const getAllTicketsController = asyncHandler(async (req: Request, res: Response) => {
  const { tickets, meta } = await SupportService.getAllTickets(req.query as any);
  return sendSuccess(res, 200, 'All support tickets retrieved successfully', tickets, meta);
});

export const escalateTicketController = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const userName = req.user ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() : 'Customer';
  const role = req.user?.role;
  const ticket = await SupportService.escalateTicket(req.params.id, userId, userName, role, req.body);
  return sendSuccess(res, 200, 'Support ticket escalated successfully', ticket);
});

export const getSlaBreachedTicketsController = asyncHandler(async (req: Request, res: Response) => {
  const { tickets, meta } = await SupportService.getSlaBreachedTickets(req.query as any);
  return sendSuccess(res, 200, 'SLA breached support tickets retrieved successfully', tickets, meta);
});
