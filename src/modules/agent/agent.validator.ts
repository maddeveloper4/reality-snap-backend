import { z } from 'zod';

export const createAgentSchema = z.object({
  licenseNumber: z.string().optional(),
  experienceYears: z.number().min(0).optional(),
  agencyName: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  operatingLocalities: z.array(z.string()).default([]),
});

export const updateAgentSchema = createAgentSchema.partial();

export const verifyAgentSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const agentQuerySchema = z.object({
  city: z.string().optional(),
  locality: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateAgentInput = z.infer<typeof createAgentSchema>;
export type UpdateAgentInput = z.infer<typeof updateAgentSchema>;
export type VerifyAgentInput = z.infer<typeof verifyAgentSchema>;
export type AgentQueryInput = z.infer<typeof agentQuerySchema>;
