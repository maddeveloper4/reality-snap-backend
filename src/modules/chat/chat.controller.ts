import { Request, Response } from 'express';
import { ChatService } from './chat.service';
import { sendSuccess, asyncHandler } from '../../utils';

export const startConversationController = asyncHandler(async (req: Request, res: Response) => {
  const conversation = await ChatService.startConversation(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Conversation started successfully', conversation);
});

export const getUserConversationsController = asyncHandler(async (req: Request, res: Response) => {
  const { conversations, meta } = await ChatService.getUserConversations(req.user!.id, req.query as any);
  return sendSuccess(res, 200, 'Conversations retrieved successfully', conversations, meta);
});

export const getConversationByIdController = asyncHandler(async (req: Request, res: Response) => {
  const conversation = await ChatService.getConversationById(req.user!.id, req.params.id);
  return sendSuccess(res, 200, 'Conversation details retrieved successfully', conversation);
});

export const getMessagesController = asyncHandler(async (req: Request, res: Response) => {
  const { messages, meta } = await ChatService.getMessages(req.user!.id, req.params.id, req.query as any);
  return sendSuccess(res, 200, 'Messages retrieved successfully', messages, meta);
});

export const sendMessageController = asyncHandler(async (req: Request, res: Response) => {
  const message = await ChatService.sendMessage(req.user!.id, req.params.id, req.body);
  return sendSuccess(res, 201, 'Message sent successfully', message);
});

export const markAsReadController = asyncHandler(async (req: Request, res: Response) => {
  const result = await ChatService.markAsRead(req.user!.id, req.params.id);
  return sendSuccess(res, 200, 'Conversation marked as read', result);
});

export const sendAttachmentMessageController = asyncHandler(async (req: Request, res: Response) => {
  const message = await ChatService.sendAttachmentMessage(
    req.user!.id,
    req.params.id,
    req.file,
    req.body.caption
  );
  return sendSuccess(res, 201, 'Attachment sent successfully', message);
});
