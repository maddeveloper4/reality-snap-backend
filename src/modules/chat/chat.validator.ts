import { z } from 'zod';

export const startConversationSchema = z.object({
  recipientId: z.string().optional(),
  propertyId: z.string().optional(),
  initialMessage: z.string().max(5000).optional(),
  type: z.string().optional(),
  subject: z.string().optional(),
}).refine(data => data.recipientId || data.type === 'support', {
  message: "Recipient User ID is required unless starting a support chat",
  path: ["recipientId"]
});

export const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message content cannot be empty').max(5000),
  attachments: z
    .array(
      z.object({
        url: z.string().url('Invalid attachment URL'),
        fileType: z.string().optional(),
        fileName: z.string().optional(),
      })
    )
    .optional(),
});

export const conversationQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export const messageQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
});

export type StartConversationInput = z.infer<typeof startConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type ConversationQueryInput = z.infer<typeof conversationQuerySchema>;
export type MessageQueryInput = z.infer<typeof messageQuerySchema>;
