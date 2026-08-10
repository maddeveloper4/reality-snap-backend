import { z } from 'zod';

export const createLeadSchema = z.object({
  property: z.string().optional(),
  project: z.string().optional(),
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(5),
  message: z.string().max(2000).optional(),
});

export const updateLeadStatusSchema = z.object({
  status: z.enum(['new', 'contacted', 'qualified', 'closed', 'rejected']),
  notes: z.string().max(3000).optional(),
});

export const leadQuerySchema = z.object({
  status: z.enum(['new', 'contacted', 'qualified', 'closed', 'rejected']).optional(),
  property: z.string().optional(),
  project: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;
export type LeadQueryInput = z.infer<typeof leadQuerySchema>;
