import { z } from 'zod';

export const createTicketSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(200),
  category: z
    .enum(['general', 'technical', 'billing', 'property', 'auction', 'other'])
    .default('general'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(4000),
  attachments: z.array(z.string().url()).optional(),
});

export const addReplySchema = z.object({
  message: z.string().min(1, 'Message is required').max(4000),
  attachments: z.array(z.string().url()).optional(),
});

export const updateTicketStatusSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
});

export const ticketQuerySchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  category: z.enum(['general', 'technical', 'billing', 'property', 'auction', 'other']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  role: z.enum(['buyer', 'agent', 'owner', 'builder', 'vendor', 'admin']).optional(),
  userRole: z.enum(['buyer', 'agent', 'owner', 'builder', 'vendor', 'admin']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});


export const escalateTicketSchema = z.object({
  reason: z.string().min(5, 'Escalation reason must be at least 5 characters').max(1000),
  level: z.number().int().min(1).max(3).optional(),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type AddReplyInput = z.infer<typeof addReplySchema>;
export type UpdateTicketStatusInput = z.infer<typeof updateTicketStatusSchema>;
export type EscalateTicketInput = z.infer<typeof escalateTicketSchema>;
export type TicketQueryInput = z.infer<typeof ticketQuerySchema>;
