import { z } from 'zod';

export const createAgentSchema = z.object({
  licenseNumber: z.string().optional(),
  experienceYears: z.number().min(0).optional(),
  agencyName: z.string().optional(),
  specialization: z.string().trim().max(120).optional(),
  teamName: z.string().optional(),
  logo: z.string().optional().or(z.literal('')),
  coverImage: z.string().optional().or(z.literal('')),
  description: z.string().max(5000).optional(),
  whyChooseMe: z.array(z.string()).optional(),
  serviceAreas: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  socialLinks: z
    .object({
      linkedin: z.string().optional(),
      facebook: z.string().optional(),
      twitter: z.string().optional(),
      instagram: z.string().optional(),
      youtube: z.string().optional(),
      website: z.string().optional(),
    })
    .passthrough()
    .optional(),
  isAgencyLead: z.boolean().optional(),
  city: z.string().min(1, 'City is required'),
  operatingLocalities: z.array(z.string()).default([]),
  teamMembers: z.array(z.any()).optional(),
});

export const updateAgentSchema = createAgentSchema.partial();

export const verifyAgentSchema = z.object({
  isVerified: z.boolean().default(true),
});

export const addTeamMemberSchema = z.object({
  name: z.string().min(2, 'Member name must be at least 2 characters'),
  role: z
    .enum([
      'associate',
      'specialist',
      'junior_agent',
      'team_lead',
      'coordinator',
      'admin',
      'editor',
      'member',
    ])
    .default('associate'),
  phone: z.string().optional(),
  email: z.string().email('Invalid email address').optional(),
  designation: z.string().optional(),
  dealsClosed: z.number().min(0).default(0),
});

export const updateTeamMemberSchema = addTeamMemberSchema.partial();

export const agentQuerySchema = z.object({
  user: z.string().optional(),
  userId: z.string().optional(),
  city: z.string().optional(),
  locality: z.string().optional(),
  specialization: z.string().optional(),
  search: z.string().optional(),
  sort: z.enum(['rating', 'deals', 'experience', 'newest']).default('rating'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export const agentPropertiesQuerySchema = z.object({
  listingType: z.enum(['sale', 'rent', 'lease', 'buy']).optional(),
  status: z.enum(['available', 'sold', 'rented', 'all']).default('available'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'views']).default('newest'),
});

export const agentPortfolioItemSchema = z.object({
  title: z.string().min(2, 'Project title must be at least 2 characters'),
  description: z.string().optional(),
  images: z.array(z.string()).default([]),
  videoUrls: z.array(z.string()).default([]),
  virtualTourUrl: z.string().url().optional().or(z.literal('')),
  completionYear: z.coerce.number().min(1950).max(2100).optional(),
  location: z.string().optional(),
});

export type CreateAgentInput = z.infer<typeof createAgentSchema>;
export type UpdateAgentInput = z.infer<typeof updateAgentSchema>;
export type VerifyAgentInput = z.infer<typeof verifyAgentSchema>;
export type AddTeamMemberInput = z.infer<typeof addTeamMemberSchema>;
export type UpdateTeamMemberInput = z.infer<typeof updateTeamMemberSchema>;
export type AgentQueryInput = z.infer<typeof agentQuerySchema>;
export type AgentPropertiesQueryInput = z.infer<typeof agentPropertiesQuerySchema>;
export type AgentPortfolioItemInput = z.infer<typeof agentPortfolioItemSchema>;


