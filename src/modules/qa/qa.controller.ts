import { Request, Response } from 'express';
import { asyncHandler, sendSuccess } from '../../utils';
import { QAService } from './qa.service';
import { QATargetType } from './qa.model';

export const createQuestionController = asyncHandler(async (req: Request, res: Response) => {
  const question = await QAService.createQuestion(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Question submitted successfully', question);
});

export const getQuestionsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await QAService.getQuestions(req.query as any, req.user?.id, req.user?.role);
  return sendSuccess(res, 200, 'Questions retrieved successfully', result.questions, result.meta);
});

export const getQuestionByIdController = asyncHandler(async (req: Request, res: Response) => {
  const question = await QAService.getQuestionById(req.params.id, req.user?.id, req.user?.role);
  return sendSuccess(res, 200, 'Question details retrieved successfully', question);
});

export const updateQuestionController = asyncHandler(async (req: Request, res: Response) => {
  const question = await QAService.updateQuestion(req.params.id, req.user!.id, req.user?.role, req.body);
  return sendSuccess(res, 200, 'Question updated successfully', question);
});

export const deleteQuestionController = asyncHandler(async (req: Request, res: Response) => {
  await QAService.deleteQuestion(req.params.id, req.user!.id, req.user?.role);
  return sendSuccess(res, 200, 'Question deleted successfully');
});

export const toggleHelpfulQuestionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await QAService.toggleHelpfulQuestion(req.params.id, req.user!.id);
  return sendSuccess(res, 200, 'Helpful feedback recorded', result);
});

export const pinQuestionController = asyncHandler(async (req: Request, res: Response) => {
  const question = await QAService.pinQuestion(req.params.id, req.user!.id, req.user?.role, req.body.isPinned);
  return sendSuccess(res, 200, 'Question pin status updated successfully', question);
});

export const updateQuestionStatusController = asyncHandler(async (req: Request, res: Response) => {
  const question = await QAService.updateQuestionStatus(req.params.id, req.user!.id, req.user?.role, req.body.status);
  return sendSuccess(res, 200, 'Question status updated successfully', question);
});

export const reportQuestionController = asyncHandler(async (req: Request, res: Response) => {
  const result = await QAService.reportQuestion(req.params.id, req.user!.id, req.body.reason);
  return sendSuccess(res, 200, 'Question reported for review', result);
});

export const addAnswerController = asyncHandler(async (req: Request, res: Response) => {
  const answer = await QAService.addAnswer(req.params.id, req.user!.id, req.user?.role, req.body);
  return sendSuccess(res, 201, 'Answer submitted successfully', answer);
});

export const updateAnswerController = asyncHandler(async (req: Request, res: Response) => {
  const answer = await QAService.updateAnswer(req.params.id, req.params.answerId, req.user!.id, req.user?.role, req.body);
  return sendSuccess(res, 200, 'Answer updated successfully', answer);
});

export const deleteAnswerController = asyncHandler(async (req: Request, res: Response) => {
  await QAService.deleteAnswer(req.params.id, req.params.answerId, req.user!.id, req.user?.role);
  return sendSuccess(res, 200, 'Answer deleted successfully');
});

export const toggleHelpfulAnswerController = asyncHandler(async (req: Request, res: Response) => {
  const result = await QAService.toggleHelpfulAnswer(req.params.id, req.params.answerId, req.user!.id);
  return sendSuccess(res, 200, 'Answer helpful feedback recorded', result);
});

export const acceptAnswerController = asyncHandler(async (req: Request, res: Response) => {
  const question = await QAService.acceptAnswer(req.params.id, req.params.answerId, req.user!.id, req.user?.role);
  return sendSuccess(res, 200, 'Answer marked as accepted successfully', question);
});

export const reportAnswerController = asyncHandler(async (req: Request, res: Response) => {
  const result = await QAService.reportAnswer(req.params.id, req.params.answerId, req.user!.id, req.body.reason);
  return sendSuccess(res, 200, 'Answer reported for review', result);
});

export const getQAStatsController = asyncHandler(async (req: Request, res: Response) => {
  const stats = await QAService.getQAStats(req.params.targetType as QATargetType, req.params.targetId);
  return sendSuccess(res, 200, 'Q&A statistics retrieved successfully', stats);
});

export const getMyQuestionsController = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const result = await QAService.getMyQuestions(req.user!.id, page, limit);
  return sendSuccess(res, 200, 'Your submitted questions retrieved successfully', result.questions, result.meta);
});

export const getMyAssignedQuestionsController = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const result = await QAService.getMyAssignedQuestions(req.user!.id, req.user!.role, page, limit);
  return sendSuccess(res, 200, 'Assigned questions retrieved successfully', result.questions, result.meta);
});
