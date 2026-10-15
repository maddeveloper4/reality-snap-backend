import { z } from 'zod';

export const AUCTION_DOCUMENT_CATEGORIES = [
  'auction_notice',
  'sale_notice',
  'drt_order',
  'property_details',
  'sale_terms',
  'emd_details',
  'title_report',
  'other',
] as const;

export const auctionDocumentItemSchema = z.object({
  name: z.string().min(1, 'Document name is required'),
  url: z.string().url('Invalid document URL'),
  category: z.enum(AUCTION_DOCUMENT_CATEGORIES).default('other').optional(),
});

export const addAuctionDocumentSchema = z.object({
  name: z.string().min(1, 'Document name is required'),
  url: z.string().url('Invalid document URL'),
  category: z.enum(AUCTION_DOCUMENT_CATEGORIES).default('other').optional(),
});

export const bankDetailsValidationSchema = z.object({
  name: z.string().trim().max(150).optional(),
  branch: z.string().trim().max(150).optional(),
  contactPerson: z.string().trim().max(150).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
});

export const createAuctionSchema = z.object({
  auctionId: z.string().trim().max(100).optional(),
  property: z.string().min(1, 'Property ID is required'),
  title: z.string().min(5).max(150),
  startingBid: z.number().positive(),
  reservePrice: z.number().positive().optional(),
  minBidIncrement: z.number().min(100),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  terms: z.string().max(3000).optional(),
  brochureUrl: z.string().url('Invalid brochure URL').optional(),
  images: z.array(z.string().url('Invalid image URL')).optional(),
  documents: z.array(auctionDocumentItemSchema).optional(),
  bankDetails: bankDetailsValidationSchema.optional(),
  emdAmount: z.number().positive().optional(),
  propertySpecs: z.array(z.object({
    label: z.string().trim().optional(),
    value: z.string().trim().optional(),
  })).optional(),
  inspectionSchedule: z.array(z.object({
    date: z.coerce.date().optional(),
    startTime: z.string().trim().optional(),
    endTime: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  })).optional(),
});

export const placeBidSchema = z.object({
  bidAmount: z.number().positive('Bid amount must be positive'),
});

export const auctionQuerySchema = z.object({
  auctionId: z.string().optional(),
  status: z.enum(['upcoming', 'active', 'completed', 'cancelled', 'all']).optional(),
  property: z.string().optional(),
  search: z.string().optional(),
  q: z.string().optional(),
  type: z.string().optional(),
  auctionType: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  bank: z.string().optional(),
  city: z.string().optional(),
  sort: z.enum(['newest', 'ending_soon', 'price_asc', 'price_desc']).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export const topBanksQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(20).optional(),
  status: z.enum(['upcoming', 'active', 'completed', 'cancelled', 'all']).optional(),
});

export const lockEmdSchema = z.object({
  depositAmount: z.number().positive('Deposit amount must be positive'),
  depositTransactionId: z.string().optional(),
});

export const settleEscrowSchema = z.object({
  decision: z.enum(['refund', 'release', 'forfeit']),
  refundTransactionId: z.string().optional(),
});

export const updateAuctionSchema = z.object({
  auctionId: z.string().trim().max(100).optional(),
  title: z.string().min(5).max(150).optional(),
  startingBid: z.number().positive().optional(),
  reservePrice: z.number().positive().optional(),
  minBidIncrement: z.number().min(100).optional(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  terms: z.string().max(3000).optional(),
  brochureUrl: z.string().url('Invalid brochure URL').optional(),
  images: z.array(z.string().url('Invalid image URL')).optional(),
  documents: z.array(auctionDocumentItemSchema).optional(),
  bankDetails: bankDetailsValidationSchema.optional(),
  emdAmount: z.number().positive().optional(),
  propertySpecs: z.array(z.object({
    label: z.string().trim().optional(),
    value: z.string().trim().optional(),
  })).optional(),
  inspectionSchedule: z.array(z.object({
    date: z.coerce.date().optional(),
    startTime: z.string().trim().optional(),
    endTime: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  })).optional(),
  status: z.enum(['upcoming', 'active', 'completed', 'cancelled']).optional(),
});

export type CreateAuctionInput = z.infer<typeof createAuctionSchema>;
export type UpdateAuctionInput = z.infer<typeof updateAuctionSchema>;
export type PlaceBidInput = z.infer<typeof placeBidSchema>;
export type AuctionQueryInput = z.infer<typeof auctionQuerySchema>;
export type LockEmdInput = z.infer<typeof lockEmdSchema>;
export type SettleEscrowInput = z.infer<typeof settleEscrowSchema>;
export type AddAuctionDocumentInput = z.infer<typeof addAuctionDocumentSchema>;
export type TopBanksQueryInput = z.infer<typeof topBanksQuerySchema>;
