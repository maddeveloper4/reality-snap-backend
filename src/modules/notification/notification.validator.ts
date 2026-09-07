import { z } from 'zod';

export const updateNotificationPreferencesSchema = z.object({
  channels: z
    .object({
      push: z.boolean().optional(),
      email: z.boolean().optional(),
      sms: z.boolean().optional(),
      whatsapp: z.boolean().optional(),
    })
    .optional(),
  categories: z
    .object({
      leads: z.boolean().optional(),
      propertyAlerts: z.boolean().optional(),
      auctionUpdates: z.boolean().optional(),
      marketing: z.boolean().optional(),
    })
    .optional(),
  frequency: z.enum(['instant', 'daily', 'weekly', 'muted']).optional(),
});

export type UpdateNotificationPreferencesInput = z.infer<
  typeof updateNotificationPreferencesSchema
>;

export const getNotificationsSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export type GetNotificationsQuery = z.infer<typeof getNotificationsSchema>;
