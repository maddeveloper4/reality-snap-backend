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
