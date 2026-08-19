import { z } from 'zod';

const permissionsSchema = z.object({
  properties: z
    .object({
      view: z.boolean().default(true),
      create: z.boolean().default(false),
      edit: z.boolean().default(false),
      delete: z.boolean().default(false),
      verify: z.boolean().default(false),
    })
    .default({ view: true, create: false, edit: false, delete: false, verify: false }),
  users: z
    .object({
      view: z.boolean().default(true),
      edit: z.boolean().default(false),
      ban: z.boolean().default(false),
      verifyBadge: z.boolean().default(false),
    })
    .default({ view: true, edit: false, ban: false, verifyBadge: false }),
  kyc: z
    .object({
      view: z.boolean().default(false),
      approve: z.boolean().default(false),
      reject: z.boolean().default(false),
    })
    .default({ view: false, approve: false, reject: false }),
  finance: z
    .object({
      viewRevenue: z.boolean().default(false),
      manageSubscriptions: z.boolean().default(false),
    })
    .default({ viewRevenue: false, manageSubscriptions: false }),
  moderation: z
    .object({
      reviewQueue: z.boolean().default(false),
      bulkApprove: z.boolean().default(false),
    })
    .default({ reviewQueue: false, bulkApprove: false }),
  content: z
    .object({
      manageBanners: z.boolean().default(false),
      manageSEO: z.boolean().default(false),
      manageArticles: z.boolean().default(false),
    })
    .default({ manageBanners: false, manageSEO: false, manageArticles: false }),
  support: z
    .object({
      viewTickets: z.boolean().default(false),
      replyTickets: z.boolean().default(false),
      escalateTickets: z.boolean().default(false),
    })
    .default({ viewTickets: false, replyTickets: false, escalateTickets: false }),
  auditLogs: z
    .object({
      view: z.boolean().default(false),
    })
    .default({ view: false }),
});

const partialPermissionsSchema = z.object({
  properties: z.record(z.boolean()).optional(),
  users: z.record(z.boolean()).optional(),
  kyc: z.record(z.boolean()).optional(),
  finance: z.record(z.boolean()).optional(),
  moderation: z.record(z.boolean()).optional(),
  content: z.record(z.boolean()).optional(),
  support: z.record(z.boolean()).optional(),
  auditLogs: z.record(z.boolean()).optional(),
});

export const createAdminRoleSchema = z.object({
  name: z.string().min(2, 'Role name must be at least 2 characters').max(100),
  description: z.string().max(500).optional(),
  permissions: permissionsSchema.optional(),
});

export const updateAdminRoleSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  permissions: partialPermissionsSchema.optional(),
});

export const assignRoleSchema = z.object({
  roleId: z.string().min(1, 'Role ID is required'),
});

export type CreateAdminRoleInput = z.infer<typeof createAdminRoleSchema>;
export type UpdateAdminRoleInput = z.infer<typeof updateAdminRoleSchema>;
export type AssignRoleInput = z.infer<typeof assignRoleSchema>;
