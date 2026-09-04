import { Router } from 'express';
import {
  createQuestionController,
  getQuestionsController,
  getQuestionByIdController,
  updateQuestionController,
  deleteQuestionController,
  toggleHelpfulQuestionController,
  pinQuestionController,
  updateQuestionStatusController,
  reportQuestionController,
  addAnswerController,
  updateAnswerController,
  deleteAnswerController,
  toggleHelpfulAnswerController,
  acceptAnswerController,
  reportAnswerController,
  getQAStatsController,
  getMyQuestionsController,
  getMyAssignedQuestionsController,
} from './qa.controller';
import {
  authenticate,
  optionalAuth,
  validateRequest,
  cacheResponse,
  writeRateLimiter,
} from '../../middlewares';
import {
  createQuestionSchema,
  updateQuestionSchema,
  questionQuerySchema,
  createAnswerSchema,
  updateAnswerSchema,
  pinQuestionSchema,
  updateQAStatusSchema,
  reportQASchema,
  qaStatsParamsSchema,
} from './qa.validator';

const router = Router();

// --- Personal Dashboard Feed ---
router.get('/my-questions', authenticate, getMyQuestionsController);
router.get('/my-assigned', authenticate, getMyAssignedQuestionsController);

// --- Aggregate Statistics ---
router.get(
  '/stats/:targetType/:targetId',
  validateRequest({ params: qaStatsParamsSchema }),
  cacheResponse('qa:stats', 300),
  getQAStatsController
);

// --- Questions Browsing ---
router.get(
  '/questions',
  optionalAuth,
  cacheResponse('qa:list', 120),
  validateRequest({ query: questionQuerySchema }),
  getQuestionsController
);

router.get('/questions/:id', optionalAuth, cacheResponse('qa:detail', 120), getQuestionByIdController);

// --- Question Modification & Actions ---
router.post(
  '/questions',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: createQuestionSchema }),
  createQuestionController
);

router.patch(
  '/questions/:id',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: updateQuestionSchema }),
  updateQuestionController
);

router.delete('/questions/:id', authenticate, writeRateLimiter, deleteQuestionController);

router.post('/questions/:id/helpful', authenticate, toggleHelpfulQuestionController);

router.patch(
  '/questions/:id/pin',
  authenticate,
  validateRequest({ body: pinQuestionSchema }),
  pinQuestionController
);

router.patch(
  '/questions/:id/status',
  authenticate,
  validateRequest({ body: updateQAStatusSchema }),
  updateQuestionStatusController
);

router.post(
  '/questions/:id/report',
  authenticate,
  validateRequest({ body: reportQASchema }),
  reportQuestionController
);

// --- Answers Management ---
router.post(
  '/questions/:id/answers',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: createAnswerSchema }),
  addAnswerController
);

router.patch(
  '/questions/:id/answers/:answerId',
  authenticate,
  writeRateLimiter,
  validateRequest({ body: updateAnswerSchema }),
  updateAnswerController
);

router.delete(
  '/questions/:id/answers/:answerId',
  authenticate,
  writeRateLimiter,
  deleteAnswerController
);

router.post('/questions/:id/answers/:answerId/helpful', authenticate, toggleHelpfulAnswerController);

router.post('/questions/:id/answers/:answerId/accept', authenticate, acceptAnswerController);

router.post(
  '/questions/:id/answers/:answerId/report',
  authenticate,
  validateRequest({ body: reportQASchema }),
  reportAnswerController
);

export const qaRoutes = router;
