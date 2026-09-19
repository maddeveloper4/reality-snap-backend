import { z } from 'zod';

export const ARTICLE_CATEGORIES = [
  'news',
  'buying_guide',
  'market_trends',
  'magazine_edition',
  'market_reports',
  'investment_tips',
  'area_insights',
] as const;

export const createArticleSchema = z.object({
  title: z.string().min(5).max(200),
  slug: z.string().trim().min(3).max(200).optional(),
  content: z.string().min(20),
  summary: z.string().max(1000).optional(),
  coverImage: z.string().trim().url().or(z.literal('')).optional(),
  image: z.string().trim().url().or(z.literal('')).optional(),
  category: z.string().trim().min(2).max(100),
  isFeatured: z.boolean().optional(),
  featured: z.boolean().optional(),
  tags: z.array(z.string().trim()).optional(),
  locationTags: z.array(z.string().trim()).optional(),
  status: z.enum(['draft', 'published']).default('published'),
  pdfUrl: z.string().url('Invalid PDF URL').optional(),
  digitalEditionUrl: z.string().url('Invalid Digital Edition URL').optional(),
  totalPages: z.number().int().min(1).optional(),
  edition: z.string().trim().max(100).optional(),
});

export const updateArticleSchema = createArticleSchema.partial();

export const articleQuerySchema = z.object({
  category: z.string().trim().optional(),
  search: z.string().optional(),
  status: z.enum(['draft', 'published', 'all']).optional(),
  sort: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().optional(),
  displayOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
export type ArticleQueryInput = z.infer<typeof articleQuerySchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

