import { z } from 'zod';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'closed', 'rejected'] as const;

export const createLeadSchema = z
  .object({
    property: z.string().regex(OBJECT_ID_REGEX, 'Invalid property ObjectId format').optional(),
    project: z.string().regex(OBJECT_ID_REGEX, 'Invalid project ObjectId format').optional(),
    agent: z.string().regex(OBJECT_ID_REGEX, 'Invalid agent ObjectId format').optional(),
    builder: z.string().regex(OBJECT_ID_REGEX, 'Invalid builder ObjectId format').optional(),
    vendor: z.string().regex(OBJECT_ID_REGEX, 'Invalid vendor ObjectId format').optional(),
    name: z.string().min(2, 'Name must be at least 2 characters').max(120),
    email: z.string().email('Invalid email address format'),
    phone: z.string().min(5, 'Phone number must be at least 5 digits').max(20),
    message: z.string().max(2000).optional(),
    city: z.string().optional(),
    locality: z.string().optional(),
    isMarketplaceEligible: z.boolean().optional(),
    price: z.number().min(0).optional(),
  })
  .refine((data) => data.property || data.project || data.agent || data.builder || data.vendor || data.isMarketplaceEligible, {
    message: 'Lead inquiry must specify either a property, a project, an agent, a builder, a vendor, or be marked for the marketplace',
    path: ['property'],
  });

export const updateLeadStatusSchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object' && val.status) {
    let status = val.status;
    if (status === 'interested') status = 'qualified';
    if (status === 'not_interested') status = 'rejected';
    return { ...val, status };
  }
  return val;
}, z.object({
  status: z.enum(LEAD_STATUSES),
  notes: z.string().max(3000).optional(),
}));

export const leadQuerySchema = z.preprocess((val: any) => {
  if (val && typeof val === 'object' && val.status) {
    let status = val.status;
    if (status === 'interested') status = 'qualified';
    if (status === 'not_interested') status = 'rejected';
    return { ...val, status };
  }
  return val;
}, z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  property: z.string().regex(OBJECT_ID_REGEX, 'Invalid property ObjectId format').optional(),
  project: z.string().regex(OBJECT_ID_REGEX, 'Invalid project ObjectId format').optional(),
  agent: z.string().regex(OBJECT_ID_REGEX, 'Invalid agent ObjectId format').optional(),
  builder: z.string().regex(OBJECT_ID_REGEX, 'Invalid builder ObjectId format').optional(),
  vendor: z.string().regex(OBJECT_ID_REGEX, 'Invalid vendor ObjectId format').optional(),
  city: z.string().optional(),
  search: z.string().optional(),
  type: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isPurchased: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
}));

export const marketplaceQuerySchema = z.object({
  city: z.string().optional(),
  locality: z.string().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export const createLeadWebhookSchema = z.object({
  targetUrl: z.string().url('Invalid webhook target URL format'),
  events: z
    .array(z.enum(['lead.created', 'lead.status_updated', 'lead.purchased']))
    .min(1, 'At least one subscribed event is required')
    .default(['lead.created']),
  provider: z.enum(['hubspot', 'salesforce', 'zapier', 'zoho', 'custom']).default('custom'),
  secretKey: z.string().min(8).optional(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;
export type LeadQueryInput = z.infer<typeof leadQuerySchema>;
export type MarketplaceQueryInput = z.infer<typeof marketplaceQuerySchema>;
export type CreateLeadWebhookInput = z.infer<typeof createLeadWebhookSchema>;
