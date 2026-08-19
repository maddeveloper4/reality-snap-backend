import { Router } from 'express';
import {
  startConversationController,
  getUserConversationsController,
  getConversationByIdController,
  getMessagesController,
  sendMessageController,
  sendAttachmentMessageController,
  markAsReadController,
} from './chat.controller';
import { authenticate, validateRequest, writeRateLimiter, uploadMemory } from '../../middlewares';
import {
  startConversationSchema,
  sendMessageSchema,
  conversationQuerySchema,
  messageQuerySchema,
} from './chat.validator';

const router = Router();

router.use(authenticate);

// Start conversation or get existing with user
router.post(
  '/conversations',
  writeRateLimiter,
  validateRequest({ body: startConversationSchema }),
  startConversationController
);

// Get user's active conversations
router.get(
  '/conversations',
  validateRequest({ query: conversationQuerySchema }),
  getUserConversationsController
);

// Get single conversation details
router.get('/conversations/:id', getConversationByIdController);

// Get messages history for a conversation
router.get(
  '/conversations/:id/messages',
  validateRequest({ query: messageQuerySchema }),
  getMessagesController
);

// Send message in a conversation
router.post(
  '/conversations/:id/messages',
  writeRateLimiter,
  validateRequest({ body: sendMessageSchema }),
  sendMessageController
);

// Send file & media attachment in a conversation
router.post(
  '/conversations/:id/attachment',
  writeRateLimiter,
  uploadMemory.single('file'),
  sendAttachmentMessageController
);

// Mark conversation as read
router.patch('/conversations/:id/read', markAsReadController);

export const chatRoutes = router;
